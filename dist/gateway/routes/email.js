import { Router } from 'express';
import { SendCoreClient } from '../../client.js';
export function createEmailRoutes(apiUrl) {
    const router = Router();
    router.post('/send', async (req, res) => {
        try {
            const client = new SendCoreClient({ apiKey: req.auth.apiKey, apiUrl });
            const { from, to, subject, html, text, cc, bcc, replyTo, tags } = req.body;
            if (!from) {
                res.status(400).json({ error: 'from is required' });
                return;
            }
            if (!to) {
                res.status(400).json({ error: 'to is required' });
                return;
            }
            const result = await client.post('/api/v1/emails/send', { from, to, subject, html, text, cc, bcc, replyTo, tags });
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    router.get('/logs', async (req, res) => {
        try {
            const client = new SendCoreClient({ apiKey: req.auth.apiKey, apiUrl });
            const { page, limit } = req.query;
            const result = await client.get(`/api/v1/emails/logs?page=${page || 1}&limit=${limit || 20}`);
            res.json(result);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    return router;
}
//# sourceMappingURL=email.js.map