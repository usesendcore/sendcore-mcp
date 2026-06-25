const API_KEY_HEADER = 'x-api-key';
export function authMiddleware(apiUrl) {
    return async (req, res, next) => {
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
        // Validate the key by calling the SendCore API
        try {
            const url = `${apiUrl.replace(/\/+$/, '')}/api/v1/auth/me`;
            const response = await fetch(url, {
                method: 'GET',
                headers: { 'x-api-key': key },
            });
            if (!response.ok) {
                res.status(401).json({ error: 'Invalid API key' });
                return;
            }
        }
        catch {
            res.status(503).json({ error: 'Unable to validate API key — SendCore API unreachable' });
            return;
        }
        req.auth = { apiKey: key };
        next();
    };
}
//# sourceMappingURL=auth.js.map