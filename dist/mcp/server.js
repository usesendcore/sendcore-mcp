import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { allTools } from './tools.js';
export function createMcpServer(client) {
    const server = new Server({
        name: '@sendcore/mcp-server',
        version: '0.1.0',
    }, {
        capabilities: {
            tools: {},
        },
    });
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
        tools: allTools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            inputSchema: zodToJsonSchema(tool.parameters),
            annotations: tool.annotations,
        })),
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
        const tool = allTools.find((t) => t.name === toolName);
        if (!tool) {
            throw new Error(`Unknown tool: ${toolName}`);
        }
        const parsed = tool.parameters.parse(args);
        try {
            const result = await tool.execute(client, parsed);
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