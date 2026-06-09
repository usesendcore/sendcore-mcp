import { Router } from 'express';
import { SendCoreClient } from '../../client.js';

export function createDomainRoutes(client: SendCoreClient): Router {
  const router = Router();

  router.get('/list', async (_req, res) => {
    try {
      const result = await client.get('/domains');
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/add', async (req, res) => {
    try {
      const { domain } = req.body;
      if (!domain) {
        res.status(400).json({ error: 'domain is required' });
        return;
      }
      const result = await client.post('/domains', { name: domain });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/:id/dns', async (req, res) => {
    try {
      const result = await client.get(`/domains/${req.params.id}/dns`);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
