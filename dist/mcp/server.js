import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { SendCoreApiError } from '../client.js';
import { allTools } from './tools.js';
/** challenge: the WWW-Authenticate value that makes the app show its "connect your account" screen */
export function createMcpServer(client, tools = allTools, challenge) {
    const server = new Server({
        name: 'SendCore',
        version: '0.3.0',
    }, {
        capabilities: {
            tools: {},
        },
    });
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
        tools: tools.map((tool) => {
            const securitySchemes = [{ type: 'oauth2', scopes: [tool.scope] }];
            return {
                name: tool.name,
                title: tool.title,
                description: tool.description,
                inputSchema: zodToJsonSchema(tool.parameters),
                annotations: { title: tool.title, ...tool.annotations },
                ...(challenge ? { securitySchemes, _meta: { securitySchemes } } : {}),
            };
        }),
    }));
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        if (!client) {
            return {
                content: [
                    {
                        type: 'text',
                        text: 'Authentication required. Provide your SendCore API key via the Authorization: Bearer <key> header or x-api-key header.',
                    },
                ],
                isError: true,
            };
        }
        const toolName = request.params.name;
        const args = request.params.arguments ?? {};
        const tool = tools.find((t) => t.name === toolName);
        if (!tool) {
            throw new Error(`Unknown tool: ${toolName}`);
        }
        const parsed = tool.parameters.safeParse(args);
        if (!parsed.success) {
            const problems = parsed.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');
            return { content: [{ type: 'text', text: `Please correct these details. ${problems}` }], isError: true };
        }
        try {
            const result = await tool.execute(client, parsed.data);
            return {
                content: [
                    {
                        type: 'text',
                        text: typeof result === 'string' ? result : JSON.stringify(result, null, 2),
                    },
                ],
            };
        }
        catch (err) {
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error: ${err.message}`,
                    },
                ],
                isError: true,
                ...(challenge && err instanceof SendCoreApiError && err.status === 401
                    ? { _meta: { 'mcp/www_authenticate': [`${challenge}, error="invalid_token", error_description="Connect your SendCore account again"`] } }
                    : {}),
            };
        }
    });
    return server;
}
export async function startMcpServer(client) {
    const server = createMcpServer(client);
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('[sendcore-mcp] MCP server running on stdio');
}
//# sourceMappingURL=server.js.map