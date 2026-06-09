import { Router } from 'express';
export function createAudienceRoutes(client) {
    const router = Router();
    router.post('/list/create', async (req, res) => {
        try {
            const { name } = req.body;
            if (!name) {
                res.status(400).json({ error: 'name is required' });
                return;
            }
            const result = await client.post('/api/v1/organizations/audience/lists', { name });
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    router.post('/contact/add', async (req, res) => {
        try {
            const { email, listId, firstName, lastName } = req.body;
            if (!email || !listId) {
                res.status(400).json({ error: 'email and listId are required' });
                return;
            }
            const result = await client.post('/api/v1/organizations/audience/contacts', { email, firstName, lastName, listIds: [listId] });
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    return router;
}
//# sourceMappingURL=audience.js.map