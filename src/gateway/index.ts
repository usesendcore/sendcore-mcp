import express from 'express';
import { SendCoreClient } from '../client';
import { authMiddleware } from './middleware/auth';
import { createEmailRoutes } from './routes/email';
import { createCampaignRoutes } from './routes/campaign';
import { createDomainRoutes } from './routes/domain';
import { createAudienceRoutes } from './routes/audience';
import { createWorkflowRoutes } from './routes/workflow';

export function createGateway(client: SendCoreClient, apiKey: string, port: number = 3002) {
  const app = express();

  app.use(express.json());
  app.use(authMiddleware(apiKey));

  app.use('/mcp/v1/email', createEmailRoutes(client));
  app.use('/mcp/v1/campaign', createCampaignRoutes(client));
  app.use('/mcp/v1/domain', createDomainRoutes(client));
  app.use('/mcp/v1/audience', createAudienceRoutes(client));
  app.use('/mcp/v1/workflow', createWorkflowRoutes(client));

  app.get('/mcp/v1/health', (_req, res) => {
    res.json({ status: 'ok', version: '0.1.0' });
  });

  return new Promise<void>((resolve) => {
    app.listen(port, () => {
      console.log(`[sendcore-mcp] Gateway listening on http://localhost:${port}`);
      resolve();
    });
  });
}
