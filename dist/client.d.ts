export interface GatewayConfig {
    apiKey: string;
    apiUrl: string;
}
/** An error answer from the SendCore API, with a message a person can read */
export declare class SendCoreApiError extends Error {
    readonly status: number;
    constructor(status: number, message: string);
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