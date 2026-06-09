import { z } from 'zod';

/**
 * OpenAI function-calling tool definitions for SendCore.
 * Use with OpenAI Assistants API, function calling, or any OpenAI-compatible API.
 */
export function createOpenAITools(client: { apiKey: string; baseUrl?: string }) {
  const baseUrl = (client.baseUrl || 'https://api.usesendcore.com').replace(/\/+$/, '');
  const apiKey = client.apiKey;

  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`SendCore API ${res.status}`);
    return res.json();
  };

  return [
    {
      type: 'function' as const,
      function: {
        name: 'send_email',
        description: 'Send a transactional email',
        parameters: {
          type: 'object',
          properties: {
            to: { type: 'string', description: 'Recipient email' },
            subject: { type: 'string', description: 'Subject line' },
            html: { type: 'string', description: 'HTML body' },
          },
          required: ['to', 'subject'],
        },
        execute: (args: any) => call('POST', '/emails/send', args),
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'list_domains',
        description: 'List verified sending domains',
        parameters: { type: 'object', properties: {} },
        execute: () => call('GET', '/domains'),
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'create_campaign',
        description: 'Create a draft marketing campaign',
        parameters: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            subject: { type: 'string' },
          },
          required: ['name'],
        },
        execute: (args: any) => call('POST', '/organizations/broadcasts', args),
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'add_contact',
        description: 'Add a contact to an audience list',
        parameters: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            listId: { type: 'string' },
            name: { type: 'string' },
          },
          required: ['email', 'listId'],
        },
        execute: (args: any) => call('POST', '/organizations/audience/contacts', args),
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'list_workflows',
        description: 'List automation workflows',
        parameters: { type: 'object', properties: {} },
        execute: () => call('GET', '/organizations/workflows'),
      },
    },
  ];
}
