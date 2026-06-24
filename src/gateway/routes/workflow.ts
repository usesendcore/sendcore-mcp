import { Router } from 'express';
import { SendCoreClient } from '../../client.js';

export function createWorkflowRoutes(apiUrl: string): Router {
  const router = Router();

  router.get('/list', async (req, res) => {
    try {
      const client = new SendCoreClient({ apiKey: req.auth!.apiKey, apiUrl });
      const result = await client.get('/api/v1/organizations/workflows');
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/activate', async (req, res) => {
    try {
      const client = new SendCoreClient({ apiKey: req.auth!.apiKey, apiUrl });
      const result = await client.post(`/api/v1/organizations/workflows/${req.params.id}/activate`);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/pause', async (req, res) => {
    try {
      const client = new SendCoreClient({ apiKey: req.auth!.apiKey, apiUrl });
      const result = await client.post(`/api/v1/organizations/workflows/${req.params.id}/pause`);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
