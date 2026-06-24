import { Router } from 'express';
import { SendCoreClient } from '../../client.js';

export function createCampaignRoutes(apiUrl: string): Router {
  const router = Router();

  router.post('/create', async (req, res) => {
    try {
      const client = new SendCoreClient({ apiKey: req.auth!.apiKey, apiUrl });
      const { name, subject, content, listIds } = req.body;
      if (!name) {
        res.status(400).json({ error: 'name is required' });
        return;
      }
      const result = await client.post('/api/v1/organizations/broadcasts', { name, subject, content, listIds });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/send', async (req, res) => {
    try {
      const client = new SendCoreClient({ apiKey: req.auth!.apiKey, apiUrl });
      const result = await client.post(`/api/v1/organizations/broadcasts/${req.params.id}/send`);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
