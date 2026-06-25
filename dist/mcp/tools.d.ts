import { z } from 'zod';
import { SendCoreClient } from '../client.js';
export interface McpAnnotation {
    readOnlyHint: boolean;
    openWorldHint: boolean;
    destructiveHint: boolean;
}
export interface McpTool {
    name: string;
    description: string;
    parameters: z.ZodObject<any>;
    annotations: McpAnnotation;
    execute: (client: SendCoreClient, args: Record<string, unknown>) => Promise<any>;
}
export declare const sendEmailTool: McpTool;
export declare const emailLogsTool: McpTool;
export declare const listWorkflowsTool: McpTool;
export declare const createWorkflowTool: McpTool;
export declare const activateWorkflowTool: McpTool;
export declare const createInboxTool: McpTool;
export declare const listInboxesTool: McpTool;
export declare const readEmailsTool: McpTool;
export declare const extractOtpTool: McpTool;
export declare const allTools: McpTool[];
//# sourceMappingURL=tools.d.ts.map