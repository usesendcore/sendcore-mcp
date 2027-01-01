import { z } from 'zod';
import { SendCoreClient } from '../client.js';
export interface McpAnnotation {
    readOnlyHint: boolean;
    openWorldHint: boolean;
    destructiveHint: boolean;
}
/** Access a tool needs, as granted on the SendCore consent screen */
export type Scope = 'email:send' | 'email:logs' | 'inbox:*';
export interface McpTool {
    name: string;
    title: string;
    description: string;
    parameters: z.ZodObject<any>;
    annotations: McpAnnotation;
    scope: Scope;
    /** Only when run on the user's own computer (npx sendcore-mcp), never on the hosted server */
    localOnly?: boolean;
    execute: (client: SendCoreClient, args: any) => Promise<any>;
}
/** Readable text of an HTML email. One pass, so a crafted email can't make it slow. */
export declare function htmlToText(html: string): string;
export declare const sendEmailTool: McpTool;
export declare const emailLogsTool: McpTool;
export declare const createInboxTool: McpTool;
export declare const listInboxesTool: McpTool;
export declare const deleteInboxTool: McpTool;
export declare const readEmailsTool: McpTool;
export declare const getEmailTool: McpTool;
export declare const extractOtpTool: McpTool;
export declare const sendAsAgentTool: McpTool;
export declare const allTools: McpTool[];
export declare const hostedTools: McpTool[];
//# sourceMappingURL=tools.d.ts.map