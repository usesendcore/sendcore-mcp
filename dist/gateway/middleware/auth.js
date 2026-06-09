const API_KEY_HEADER = 'x-api-key';
export function authMiddleware(apiKey) {
    return (req, res, next) => {
        const key = req.headers[API_KEY_HEADER];
        if (!key) {
            res.status(401).json({ error: 'Missing x-api-key header' });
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