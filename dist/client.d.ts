export interface GatewayConfig {
    apiKey: string;
    apiUrl: string;
}
export declare class SendCoreClient {
    private apiKey;
    private baseUrl;
    constructor(config: GatewayConfig);
    request(method: string, path: string, body?: unknown): Promise<any>;
    get(path: string): Promise<any>;
    post(path: string, body?: unknown): Promise<any>;
    put(path: string, body?: unknown): Promise<any>;
    delete(path: string): Promise<any>;
    getHealth(): Promise<{
        status: string;
    }>;
}
//# sourceMappingURL=client.d.ts.map