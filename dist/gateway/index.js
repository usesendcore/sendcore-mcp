import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { createHash } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { mcpAuthMetadataRouter } from '@modelcontextprotocol/sdk/server/auth/router.js';
import { SendCoreClient } from '../client.js';
import { createMcpServer } from '../mcp/server.js';
import { hostedTools } from '../mcp/tools.js';
import { authMiddleware } from './middleware/auth.js';
import { createEmailRoutes } from './routes/email.js';
import { createCampaignRoutes } from './routes/campaign.js';
import { createDomainRoutes } from './routes/domain.js';
import { createAudienceRoutes } from './routes/audience.js';
const PUBLIC_URL = 'https://mcp.usesendcore.com';
const RESOURCE = `${PUBLIC_URL}/mcp/v1/protocol`;
const SCOPES = [...new Set(hostedTools.map((t) => t.scope))];
const CHALLENGE = `Bearer resource_metadata="${PUBLIC_URL}/.well-known/oauth-protected-resource/mcp/v1/protocol", scope="${SCOPES.join(' ')}"`;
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
    // ChatGPT and Claude call from a few shared addresses, so signed-in users are limited one by one.
    // The address limit on top stops made-up keys from getting a fresh allowance each.
    const limiter = (max, keyGenerator) => rateLimit({
        windowMs: 60 * 1000,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator,
        message: { error: 'Too many requests. Please wait a minute and try again.' },
    });
    const ip = (req) => ipKeyGenerator(req.ip || '');
    app.use(limiter(1200, ip));
    app.use(limiter(120, (req) => {
        const key = extractApiKey(req);
        return key ? createHash('sha256').update(key).digest('hex') : ip(req);
    }));
    // OAuth metadata endpoints (no auth required)
    // Advertises to OpenAI and other MCP clients the auth server to use
    app.use(mcpAuthMetadataRouter({
        oauthMetadata: {
            issuer: PUBLIC_URL,
            authorization_endpoint: 'https://usesendcore.com/oauth/authorize',
            token_endpoint: 'https://api.usesendcore.com/api/v1/oauth/token',
            response_types_supported: ['code'],
            grant_types_supported: ['authorization_code'],
            code_challenge_methods_supported: ['S256'],
            token_endpoint_auth_methods_supported: ['none'],
            scopes_supported: SCOPES,
        },
        resourceServerUrl: new URL(RESOURCE),
        scopesSupported: SCOPES,
        resourceName: 'SendCore',
        serviceDocumentationUrl: new URL('https://usesendcore.com/docs'),
    }));
    // Some apps look for the same document at the root address
    app.get('/.well-known/oauth-protected-resource', (_req, res) => {
        res.json({
            resource: RESOURCE,
            authorization_servers: [PUBLIC_URL],
            scopes_supported: SCOPES,
            resource_name: 'SendCore',
            resource_documentation: 'https://usesendcore.com/docs',
        });
    });
    // OpenAI MCP directory verification (no auth required)
    app.get('/.well-known/openai-apps-challenge', (_req, res) => {
        res.type('text/plain').send('tqVZjhZsFqoBmzUKjeIOZ04LKIxEKH5zSr8h6IyCXYI');
    });
    // Public health check (no auth required)
    app.get('/mcp/v1/health', async (_req, res) => {
        res.json({ status: 'ok', version: '0.3.0' });
    });
    // Body parser for all routes
    app.use(express.json({ limit: '5mb' }));
    // MCP protocol (Streamable HTTP). Every request stands alone and uses the sign-in it carries: there
    // is no stored session to borrow, and restarts or a second server don't disconnect anyone.
    app.post('/mcp/v1/protocol', async (req, res) => {
        const apiKey = extractApiKey(req);
        const messages = Array.isArray(req.body) ? req.body : [req.body];
        // The tool list is public; using a tool needs a SendCore account
        if (!apiKey && messages.some((m) => m?.method === 'tools/call')) {
            res.setHeader('WWW-Authenticate', CHALLENGE);
            res.status(401).json({
                jsonrpc: '2.0',
                error: { code: -32001, message: 'Connect your SendCore account first' },
                id: messages[0]?.id ?? null,
            });
            return;
        }
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
        const server = createMcpServer(apiKey ? new SendCoreClient({ apiKey, apiUrl }) : undefined, hostedTools, CHALLENGE);
        res.on('close', () => {
            transport.close().catch(() => undefined);
            server.close().catch(() => undefined);
        });
        try {
            await server.connect(transport);
            await transport.handleRequest(req, res, req.body);
        }
        catch (err) {
            console.error('[sendcore-mcp] MCP protocol error:', err?.message);
            if (!res.headersSent) {
                res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null });
            }
        }
    });
    // No server-sent notifications and no sessions to end
    app.all('/mcp/v1/protocol', (_req, res) => {
        res.setHeader('Allow', 'POST');
        res.status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed' }, id: null });
    });
    // REST API routes (auth required — each route creates a per-request client)
    app.use('/mcp/v1/email', authMiddleware(apiUrl), createEmailRoutes(apiUrl));
    app.use('/mcp/v1/campaign', authMiddleware(apiUrl), createCampaignRoutes(apiUrl));
    app.use('/mcp/v1/domain', authMiddleware(apiUrl), createDomainRoutes(apiUrl));
    app.use('/mcp/v1/audience', authMiddleware(apiUrl), createAudienceRoutes(apiUrl));
    return new Promise((resolve) => {
        const server = app.listen(port, () => {
            console.log(`[sendcore-mcp] Gateway listening on http://localhost:${port}`);
            resolve(server);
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