#!/usr/bin/env node
import { SendCoreClient } from './client.js';
import { createGateway } from './gateway/index.js';
import { startMcpServer } from './mcp/server.js';
const API_KEY = process.env.SENDCORE_API_KEY || '';
const API_URL = process.env.SENDCORE_API_URL || 'https://api.usesendcore.com';
const GATEWAY_PORT = parseInt(process.env.GATEWAY_PORT || '3000', 10);
async function main() {
    const args = process.argv.slice(2);
    const mcpOnly = args.includes('--mcp-only');
    const gatewayOnly = args.includes('--gateway-only');
    if (gatewayOnly) {
        // Gateway mode — each user authenticates with their own API key
        await createGateway(API_URL, GATEWAY_PORT);
        return;
    }
    // Stdio mode or combined mode requires an API key
    if (mcpOnly) {
        if (!API_KEY) {
            console.error('ERROR: SENDCORE_API_KEY environment variable is required for stdio mode');
            console.error('Get your key: Dashboard → API Keys → Create MCP Key');
            process.exit(1);
        }
        const client = new SendCoreClient({ apiKey: API_KEY, apiUrl: API_URL });
        await startMcpServer(client);
        return;
    }
    // Default: run both
    if (!API_KEY) {
        console.warn('WARNING: SENDCORE_API_KEY not set — users must provide their own API key via Authorization header');
    }
    let client;
    if (API_KEY) {
        client = new SendCoreClient({ apiKey: API_KEY, apiUrl: API_URL });
    }
    await Promise.all([
        createGateway(API_URL, GATEWAY_PORT),
        ...(client ? [startMcpServer(client)] : []),
    ]);
}
main().catch((err) => {
    console.error('[sendcore-mcp] Fatal error:', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map