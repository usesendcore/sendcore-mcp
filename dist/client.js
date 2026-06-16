export class SendCoreClient {
    apiKey;
    baseUrl;
    constructor(config) {
        this.apiKey = config.apiKey;
        this.baseUrl = config.apiUrl.replace(/\/+$/, '');
    }
    async request(method, path, body) {
        const normalizedPath = path.startsWith('/api/') ? path : `/api/v1${path}`;
        const url = `${this.baseUrl}${normalizedPath}`;
        const headers = {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
        };
        const res = await fetch(url, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            throw new Error(`SendCore API ${res.status}: ${text || res.statusText}`);
        }
        return res.json();
    }
    get(path) {
        return this.request('GET', path);
    }
    post(path, body) {
        return this.request('POST', path, body);
    }
    put(path, body) {
        return this.request('PUT', path, body);
    }
    delete(path) {
        return this.request('DELETE', path);
    }
    async getHealth() {
        const url = `${this.baseUrl}/api/v1/auth/me`;
        const res = await fetch(url, {
            method: 'GET',
            headers: { 'x-api-key': this.apiKey },
        });
        if (!res.ok) {
            throw new Error(`Health check failed: ${res.status}`);
        }
        return { status: 'ok' };
    }
}
//# sourceMappingURL=client.js.map