import express from 'express';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { createMcpServer } from '../mcp/server.js';
import { authMiddleware } from './middleware/auth.js';
import { createEmailRoutes } from './routes/email.js';
import { createCampaignRoutes } from './routes/campaign.js';
import { createDomainRoutes } from './routes/domain.js';
import { createAudienceRoutes } from './routes/audience.js';
import { createWorkflowRoutes } from './routes/workflow.js';
export function createGateway(client, apiKey, port = 3000) {
    const app = express();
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
    // Public health check (no auth required)
    app.get('/mcp/v1/health', async (_req, res) => {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000);
            await client.request('GET', '/api/v1/auth/me');
            clearTimeout(timeout);
            res.json({ status: 'ok', version: '0.1.0' });
        }
        catch {
            res.json({ status: 'ok', version: '0.1.0', note: 'API unreachable' });
        }
    });
    // Auth runs before body parser so invalid auth returns 401, not a body-parse 400
    app.use(authMiddleware(apiKey));
    // Body parser for downstream routes
    app.use(express.json());
    // MCP protocol sessions by session ID
    const sessions = new Map();
    // Streamable HTTP transport for MCP protocol
    app.post('/mcp/v1/protocol', async (req, res) => {
        const sessionId = req.headers['mcp-session-id'];
        try {
            let transport;
            let server;
            if (sessionId && sessions.has(sessionId)) {
                // Existing session
                const session = sessions.get(sessionId);
                transport = session.transport;
                server = session.server;
            }
            else if (!sessionId && isInitializeRequest(req.body)) {
                // New session
                transport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: () => randomUUID(),
                    onsessioninitialized: (sid) => {
                        sessions.set(sid, { transport, server });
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
    // REST API routes
    app.use('/mcp/v1/email', createEmailRoutes(client));
    app.use('/mcp/v1/campaign', createCampaignRoutes(client));
    app.use('/mcp/v1/domain', createDomainRoutes(client));
    app.use('/mcp/v1/audience', createAudienceRoutes(client));
    app.use('/mcp/v1/workflow', createWorkflowRoutes(client));
    return new Promise((resolve) => {
        app.listen(port, () => {
            console.log(`[sendcore-mcp] Gateway listening on http://localhost:${port}`);
            resolve();
        });
    });
}
//# sourceMappingURL=index.js.map