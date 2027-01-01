/** An error answer from the SendCore API, with a message a person can read */
export class SendCoreApiError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
function errorMessage(status, body) {
    if (status === 401)
        return 'Your SendCore connection is no longer valid. Please connect your account again.';
    if (status === 429)
        return 'Too many requests. Please wait a minute and try again.';
    if (status >= 500)
        return 'SendCore is temporarily unavailable. Please try again shortly.';
    try {
        const { message } = JSON.parse(body);
        if (message)
            return Array.isArray(message) ? message.join(', ') : String(message);
    }
    catch {
        // not JSON
    }
    return `The request was refused (${status}).`;
}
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
            throw new SendCoreApiError(res.status, errorMessage(res.status, text));
        }
        const text = await res.text();
        return text ? JSON.parse(text) : {};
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