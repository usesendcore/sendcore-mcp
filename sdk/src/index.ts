export interface SendCoreConfig {
  apiKey: string;
  baseUrl?: string;
}

export class SendCoreClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: SendCoreConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl || 'https://api.usesendcore.com').replace(/\/+$/, '');
  }

  private async request(method: string, path: string, body?: unknown): Promise<any> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`SendCore API ${res.status}: ${text}`);
    }
    return res.json();
  }

  email = {
    send: (params: { from: string; to: string | string[]; subject?: string; html?: string; text?: string; cc?: string | string[]; bcc?: string | string[]; replyTo?: string | string[]; tags?: Record<string, string> }) =>
      this.request('POST', '/emails/send', params),
    logs: (params?: { page?: number; limit?: number }) =>
      this.request('GET', `/emails/logs?page=${params?.page || 1}&limit=${params?.limit || 20}`),
  };

  domain = {
    list: () => this.request('GET', '/domains'),
    add: (domain: string) => this.request('POST', '/domains', { domain }),
    dns: (id: string) => this.request('GET', `/domains/${id}/dns`),
  };

  campaign = {
    create: (params: { name: string; subject?: string; content?: string; audienceId?: string }) =>
      this.request('POST', '/organizations/broadcasts', params),
    send: (id: string) => this.request('POST', `/organizations/broadcasts/${id}/send`),
  };

  audience = {
    createList: (name: string) => this.request('POST', '/organizations/audience/lists', { name }),
    addContact: (params: { email: string; listId: string; name?: string }) =>
      this.request('POST', '/organizations/audience/contacts', params),
  };

  workflow = {
    list: () => this.request('GET', '/organizations/workflows'),
    activate: (id: string) => this.request('POST', `/organizations/workflows/${id}/activate`),
    pause: (id: string) => this.request('POST', `/organizations/workflows/${id}/pause`),
  };
}
