import express from 'express';
import { authMiddleware } from './middleware/auth.js';
import { createEmailRoutes } from './routes/email.js';
import { createCampaignRoutes } from './routes/campaign.js';
import { createDomainRoutes } from './routes/domain.js';
import { createAudienceRoutes } from './routes/audience.js';
import { createWorkflowRoutes } from './routes/workflow.js';
export function createGateway(client, apiKey, port = 3000) {
    const app = express();
    app.use(express.json());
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
    app.use(authMiddleware(apiKey));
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