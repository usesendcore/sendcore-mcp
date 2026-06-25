import express from 'express';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { mcpAuthMetadataRouter } from '@modelcontextprotocol/sdk/server/auth/router.js';
import { SendCoreClient } from '../client.js';
import { createMcpServer } from '../mcp/server.js';
import { authMiddleware } from './middleware/auth.js';
import { createEmailRoutes } from './routes/email.js';
import { createCampaignRoutes } from './routes/campaign.js';
import { createDomainRoutes } from './routes/domain.js';
import { createAudienceRoutes } from './routes/audience.js';
import { createWorkflowRoutes } from './routes/workflow.js';
export function createGateway(apiUrl, port = 3000) {
    const app = express();
    // Trust proxy for rate limiter behind Cloudflare / DO App Platform
    app.set('trust proxy', 1);
    // Security hardening
    app.disable('x-powered-by');
    app.use((_req, res, next) => {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        next();
    });
    app.use(rateLimit({
        windowMs: 60 * 1000,
        max: 30,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many requests — please slow down' },
    }));
    // OAuth metadata endpoints (no auth required)
    // Advertises to OpenAI and other MCP clients the auth server to use
    app.use(mcpAuthMetadataRouter({
        oauthMetadata: {
            issuer: 'https://api.usesendcore.com',
            authorization_endpoint: 'https://usesendcore.com/oauth/authorize',
            token_endpoint: 'https://api.usesendcore.com/api/v1/oauth/token',
            response_types_supported: ['code'],
            grant_types_supported: ['authorization_code'],
            code_challenge_methods_supported: ['S256'],
            token_endpoint_auth_methods_supported: ['none'],
            scopes_supported: ['email:send', 'email:logs', 'domain:*', 'campaign:*', 'audience:*', 'workflow:*'],
        },
        resourceServerUrl: new URL('https://mcp.usesendcore.com/mcp/v1/protocol'),
        resourceName: 'SendCore MCP Server',
        serviceDocumentationUrl: new URL('https://usesendcore.com/docs'),
    }));
    // OpenAI MCP directory verification (no auth required)
    app.get('/.well-known/openai-apps-challenge', (_req, res) => {
        res.type('text/plain').send('tqVZjhZsFqoBmzUKjeIOZ04LKIxEKH5zSr8h6IyCXYI');
    });
    // Public health check (no auth required)
    app.get('/mcp/v1/health', async (_req, res) => {
        res.json({ status: 'ok', version: '0.1.0' });
    });
    // Body parser for all routes
    app.use(express.json());
    // MCP protocol sessions by session ID
    const sessions = new Map();
    // Streamable HTTP transport for MCP protocol (no HTTP-level auth required)
    // Authentication happens at the MCP protocol / tool level
    app.post('/mcp/v1/protocol', async (req, res) => {
        const sessionId = req.headers['mcp-session-id'];
        try {
            let transport;
            let server;
            const apiKey = extractApiKey(req);
            if (sessionId && sessions.has(sessionId)) {
                // Existing session — upgrade client if auth provided now
                const session = sessions.get(sessionId);
                if (apiKey && !session.client) {
                    session.client = new SendCoreClient({ apiKey, apiUrl });
                }
                transport = session.transport;
                server = session.server;
            }
            else if (!sessionId && isInitializeRequest(req.body)) {
                // New session
                const client = apiKey ? new SendCoreClient({ apiKey, apiUrl }) : undefined;
                transport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: () => randomUUID(),
                    onsessioninitialized: (sid) => {
                        sessions.set(sid, { transport, server, client });
                    },
                });
                server = createMcpServer(client);
                transport.onclose = () => {
                    const sid = transport.sessionId;
                    if (sid && sessions.has(sid)) {
                        sessions.delete(sid);
                    }
                };
                await server.connect(transport);
            }
            else {
                res.status(400).json({
                    jsonrpc: '2.0',
                    error: { code: -32000, message: 'No valid session ID' },
                    id: null,
                });
                return;
            }
            // If this is a tool call on an unauthenticated session, return 401 so
            // MCP clients (Claude, ChatGPT, etc.) discover OAuth via WWW-Authenticate
            const isToolCall = req.body && typeof req.body === 'object' && 'method' in req.body && req.body.method === 'tools/call';
            if (isToolCall && sessionId && sessions.has(sessionId) && !sessions.get(sessionId).client) {
                res.setHeader('WWW-Authenticate', 'Bearer realm="SendCore MCP"');
                res.status(401).json({
                    jsonrpc: '2.0',
                    error: { code: -32001, message: 'Authentication required' },
                    id: req.body?.id ?? null,
                });
                return;
            }
            await transport.handleRequest(req, res, req.body);
        }
        catch (err) {
            console.error('[sendcore-mcp] MCP protocol error:', err);
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: '2.0',
                    error: { code: -32603, message: 'Internal server error' },
                    id: null,
                });
            }
        }
    });
    // SSE stream for receiving notifications
    app.get('/mcp/v1/protocol', async (req, res) => {
        const sessionId = req.headers['mcp-session-id'];
        if (!sessionId || !sessions.has(sessionId)) {
            res.status(400).send('Invalid or missing session ID');
            return;
        }
        const transport = sessions.get(sessionId).transport;
        await transport.handleRequest(req, res);
    });
    // Session termination
    app.delete('/mcp/v1/protocol', async (req, res) => {
        const sessionId = req.headers['mcp-session-id'];
        if (!sessionId || !sessions.has(sessionId)) {
            res.status(400).send('Invalid or missing session ID');
            return;
        }
        const transport = sessions.get(sessionId).transport;
        await transport.handleRequest(req, res);
    });
    // REST API routes (auth required — each route creates a per-request client)
    app.use('/mcp/v1/email', authMiddleware(apiUrl), createEmailRoutes(apiUrl));
    app.use('/mcp/v1/campaign', authMiddleware(apiUrl), createCampaignRoutes(apiUrl));
    app.use('/mcp/v1/domain', authMiddleware(apiUrl), createDomainRoutes(apiUrl));
    app.use('/mcp/v1/audience', authMiddleware(apiUrl), createAudienceRoutes(apiUrl));
    app.use('/mcp/v1/workflow', authMiddleware(apiUrl), createWorkflowRoutes(apiUrl));
    return new Promise((resolve) => {
        app.listen(port, () => {
            console.log(`[sendcore-mcp] Gateway listening on http://localhost:${port}`);
            resolve();
        });
    });
}
function extractApiKey(req) {
    const authHeader = req.headers['authorization'];
    if (authHeader?.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }
    return req.headers['x-api-key'];
}
//# sourceMappingURL=index.js.map