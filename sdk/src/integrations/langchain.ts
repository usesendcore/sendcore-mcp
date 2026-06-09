import { z } from 'zod';

/**
 * LangChain tool definitions for SendCore.
 * Use with LangChain agents and chains.
 */
export function createLangChainTools(clientConfig: { apiKey: string; baseUrl?: string }) {
  const baseUrl = (clientConfig.baseUrl || 'https://api.usesendcore.com').replace(/\/+$/, '');
  const apiKey = clientConfig.apiKey;

  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`SendCore API ${res.status}`);
    return res.json();
  };

  const createTool = (name: string, description: string, schema: z.ZodObject<any>, execute: (args: any) => Promise<any>) => ({
    name,
    description,
    schema,
    execute,
  });

  return {
    sendEmail: createTool(
      'send_email',
      'Send a transactional email',
      z.object({ to: z.string(), subject: z.string(), html: z.string().optional() }),
      (args) => call('POST', '/emails/send', args),
    ),
    listDomains: createTool(
      'list_domains',
      'List verified sending domains',
      z.object({}),
      () => call('GET', '/domains'),
    ),
    createCampaign: createTool(
      'create_campaign',
      'Create a draft campaign',
      z.object({ name: z.string(), subject: z.string().optional() }),
      (args) => call('POST', '/organizations/broadcasts', args),
    ),
    addContact: createTool(
      'add_contact',
      'Add contact to audience list',
      z.object({ email: z.string(), listId: z.string(), name: z.string().optional() }),
      (args) => call('POST', '/organizations/audience/contacts', args),
    ),
    listWorkflows: createTool(
      'list_workflows',
      'List automation workflows',
      z.object({}),
      () => call('GET', '/organizations/workflows'),
    ),
  };
}
