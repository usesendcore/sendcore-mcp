import { z } from 'zod';
import { SendCoreClient } from '../client.js';
export interface McpTool {
    name: string;
    description: string;
    parameters: z.ZodObject<any>;
    execute: (client: SendCoreClient, args: Record<string, unknown>) => Promise<any>;
}
export declare const sendEmailTool: McpTool;
export declare const emailLogsTool: McpTool;
export declare const listDomainsTool: McpTool;
export declare const addDomainTool: McpTool;
export declare const getDnsRecordsTool: McpTool;
export declare const createCampaignTool: McpTool;
export declare const sendCampaignTool: McpTool;
export declare const createAudienceListTool: McpTool;
export declare const addContactTool: McpTool;
export declare const listWorkflowsTool: McpTool;
export declare const activateWorkflowTool: McpTool;
export declare const pauseWorkflowTool: McpTool;
export declare const allTools: McpTool[];
//# sourceMappingURL=tools.d.ts.map