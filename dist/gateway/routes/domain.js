import { Router } from 'express';
export function createDomainRoutes(client) {
    const router = Router();
    router.get('/list', async (_req, res) => {
        try {
            const result = await client.get('/api/v1/domains');
            res.json(result);
        }
        catch (err) {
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
            const result = await client.post('/api/v1/domains', { name: domain });
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    router.get('/:id/dns', async (req, res) => {
        try {
            const result = await client.get(`/api/v1/domains/${req.params.id}/dns`);
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    return router;
}
//# sourceMappingURL=domain.js.map