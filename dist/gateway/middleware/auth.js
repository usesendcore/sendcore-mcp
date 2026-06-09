const API_KEY_HEADER = 'x-api-key';
export function authMiddleware(apiKey) {
    return (req, res, next) => {
        let key = req.headers['x-api-key'];
        if (!key) {
            const authHeader = req.headers['authorization'];
            if (authHeader?.startsWith('Bearer ')) {
                key = authHeader.slice(7);
            }
        }
        if (!key) {
            key = req.query.api_key;
        }
        if (!key) {
            res.status(401).json({ error: 'Missing API key — send via x-api-key header, Authorization: Bearer <key>, or ?api_key=<key>' });
            return;
        }
        if (key !== apiKey) {
            res.status(401).json({ error: 'Invalid API key' });
            return;
        }
        req.auth = {
            organizationId: 'gateway', // The gateway validates via the SendCore API
            scopes: ['email:send', 'email:logs', 'domain:*', 'campaign:*', 'audience:*', 'workflow:*'],
        };
        next();
    };
}
//# sourceMappingURL=auth.js.map