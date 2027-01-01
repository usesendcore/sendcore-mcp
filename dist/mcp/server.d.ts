import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SendCoreClient } from '../client.js';
import { McpTool } from './tools.js';
/** challenge: the WWW-Authenticate value that makes the app show its "connect your account" screen */
export declare function createMcpServer(client?: SendCoreClient, tools?: McpTool[], challenge?: string): Server;
export declare function startMcpServer(client: SendCoreClient): Promise<void>;
//# sourceMappingURL=server.d.ts.map