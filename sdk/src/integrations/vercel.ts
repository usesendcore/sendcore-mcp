import { z } from 'zod';

/**
 * Vercel AI SDK tool definitions for SendCore.
 * Use with the Vercel AI SDK (ai package).
 */
export function createVercelAiTools(clientConfig: { apiKey: string; baseUrl?: string }) {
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

  return {
    send_email: {
      description: 'Send a transactional email',
      parameters: z.object({
        to: z.string().describe('Recipient email'),
        subject: z.string().describe('Subject line'),
        html: z.string().optional().describe('HTML body'),
      }),
      execute: async (args: any) => call('POST', '/emails/send', args),
    },
    list_domains: {
      description: 'List verified sending domains',
      parameters: z.object({}),
      execute: async () => call('GET', '/domains'),
    },
    create_campaign: {
      description: 'Create a draft marketing campaign',
      parameters: z.object({
        name: z.string().describe('Campaign name'),
        subject: z.string().optional().describe('Email subject'),
      }),
      execute: async (args: any) => call('POST', '/organizations/broadcasts', args),
    },
    add_contact: {
      description: 'Add a contact to an audience list',
      parameters: z.object({
        email: z.string().describe('Contact email'),
        listId: z.string().describe('Audience list ID'),
      }),
      execute: async (args: any) => call('POST', '/organizations/audience/contacts', args),
    },
    list_workflows: {
      description: 'List automation workflows',
      parameters: z.object({}),
      execute: async () => call('GET', '/organizations/workflows'),
    },
  };
}
