import { Router } from 'express';
export function createWorkflowRoutes(client) {
    const router = Router();
    router.get('/list', async (_req, res) => {
        try {
            const result = await client.get('/organizations/workflows');
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    router.post('/:id/activate', async (req, res) => {
        try {
            const result = await client.post(`/organizations/workflows/${req.params.id}/activate`);
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    router.post('/:id/pause', async (req, res) => {
        try {
            const result = await client.post(`/organizations/workflows/${req.params.id}/pause`);
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    return router;
}
//# sourceMappingURL=workflow.js.map