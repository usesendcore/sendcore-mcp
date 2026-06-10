export interface GatewayConfig {
  apiKey: string;
  apiUrl: string;
}

export class SendCoreClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: GatewayConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.apiUrl.replace(/\/+$/, '');
  }

  async request(method: string, path: string, body?: unknown): Promise<any> {
    const normalizedPath = path.startsWith('/api/') ? path : `/api/v1${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;

    const headers: Record<string, string> = {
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

  get(path: string) {
    return this.request('GET', path);
  }

  post(path: string, body?: unknown) {
    return this.request('POST', path, body);
  }

  put(path: string, body?: unknown) {
    return this.request('PUT', path, body);
  }

  delete(path: string) {
    return this.request('DELETE', path);
  }

  async getHealth(): Promise<{ status: string }> {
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
