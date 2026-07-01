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

export const sendEmailTool: McpTool = {
  name: 'send_email',
  description: 'Send a transactional email. Recipient sees your verified from address. Returns the sent message status.',
  annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  parameters: z.object({
    from: z.string().email().describe('Sender email (must be a verified sending domain)'),
    to: z.union([z.string().email(), z.array(z.string().email())]).describe('Recipient email address(es) — single string or array'),
    subject: z.string().optional().describe('Email subject line'),
    html: z.string().optional().describe('HTML body of the email'),
    text: z.string().optional().describe('Plain text body (used when HTML not supported)'),
    cc: z.union([z.string().email(), z.array(z.string().email())]).optional().describe('CC recipient(s)'),
    bcc: z.union([z.string().email(), z.array(z.string().email())]).optional().describe('BCC recipient(s)'),
    replyTo: z.union([z.string().email(), z.array(z.string().email())]).optional().describe('Reply-to address(es)'),
    tags: z.record(z.string()).optional().describe('Custom tags for categorization'),
  }),
  async execute(client, args) {
    return client.post('/emails/send', args);
  },
};

export const emailLogsTool: McpTool = {
  name: 'email_logs',
  description: 'Get recent email logs. Shows delivery status, recipient, subject, and timestamps.',
  annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  parameters: z.object({
    page: z.number().optional().describe('Page number (default 1)'),
    limit: z.number().optional().describe('Results per page (default 20, max 100)'),
  }),
  async execute(client, args) {
    return client.get(`/emails/logs?page=${args.page || 1}&limit=${args.limit || 20}`);
  },
};

// Domain tools — commented out for initial submission
// export const listDomainsTool: McpTool = { ... };
// export const addDomainTool: McpTool = { ... };
// export const getDnsRecordsTool: McpTool = { ... };

// Campaign tools — commented out for initial submission
// export const createCampaignTool: McpTool = { ... };
// export const sendCampaignTool: McpTool = { ... };

// Audience tools — commented out for initial submission
// export const createAudienceListTool: McpTool = { ... };
// export const addContactTool: McpTool = { ... };

export const listWorkflowsTool: McpTool = {
  name: 'list_workflows',
  description: 'List all automation workflows. Shows status (ACTIVE, DRAFT, PAUSED), trigger type, and execution count.',
  annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  parameters: z.object({}),
  async execute(client) {
    return client.get('/organizations/workflows');
  },
};

export const createWorkflowTool: McpTool = {
  name: 'create_workflow',
  description: 'Create a new automation workflow. Supports triggers: contact.created, contact.updated, audience.joined, email.opened, email.clicked, email.bounced, broadcast.completed, schedule, manual, webhook.',
  annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: false },
  parameters: z.object({
    name: z.string().describe('Workflow name'),
    description: z.string().optional().describe('Optional description'),
    triggerType: z.enum(['contact.created', 'contact.updated', 'audience.joined', 'email.opened', 'email.clicked', 'email.bounced', 'broadcast.completed', 'schedule', 'manual', 'webhook']).describe('Trigger type'),
    triggerConfig: z.record(z.any()).optional().describe('Trigger configuration object (e.g. { cron: "0 9 * * 1" } for schedule)'),
    steps: z.array(z.object({
      type: z.enum(['send_email', 'send_template', 'wait', 'condition', 'ai_generate', 'api_request', 'add_to_list', 'remove_from_list', 'update_contact', 'trigger_webhook', 'end']).describe('Step type'),
      config: z.record(z.any()).describe('Step configuration'),
      label: z.string().optional().describe('Optional label for the step'),
      order: z.number().optional().describe('Step order (0-based)'),
    })).optional().describe('Optional initial steps'),
  }),
  async execute(client, args) {
    const body: any = {
      name: args.name,
      description: args.description,
      triggerType: args.triggerType,
    };
    if (args.triggerConfig) body.triggerConfig = args.triggerConfig;
    if (args.steps) body.steps = args.steps;
    return client.post('/organizations/workflows', body);
  },
};

// Full workflow tools — commented out for initial submission
// export const getWorkflowTool: McpTool = { ... };
// export const updateWorkflowTool: McpTool = { ... };
// export const deleteWorkflowTool: McpTool = { ... };
// export const testWorkflowTool: McpTool = { ... };

export const activateWorkflowTool: McpTool = {
  name: 'activate_workflow',
  description: 'Activate a workflow so it starts running on its trigger conditions.',
  annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  parameters: z.object({
    workflowId: z.string().describe('Workflow ID to activate'),
  }),
  async execute(client, args) {
    return client.post(`/organizations/workflows/${args.workflowId}/activate`);
  },
};

// export const pauseWorkflowTool: McpTool = { ... };
// export const addStepTool: McpTool = { ... };
// export const updateStepTool: McpTool = { ... };
// export const deleteStepTool: McpTool = { ... };
// export const reorderStepsTool: McpTool = { ... };
// export const listExecutionsTool: McpTool = { ... };
// export const getExecutionTool: McpTool = { ... };
// export const aiGenerateWorkflowTool: McpTool = { ... };

export const deleteInboxTool: McpTool = {
  name: 'delete_inbox',
  description: 'Delete an agent inbox and stop receiving email at that address.',
  annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: true },
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID to delete'),
  }),
  async execute(client, args) {
    return client.delete(`/agent-inboxes/${args.inboxId}`);
  },
};

export const createInboxTool: McpTool = {
  name: 'create_inbox',
  description: 'Create a new agent inbox. Returns an email address that your AI agent can receive email at. Optionally set a webhook URL to be notified of incoming email.',
  annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  parameters: z.object({
    displayName: z.string().optional().describe('Human-friendly name for this inbox'),
    webhookUrl: z.string().url().optional().describe('URL to receive POST webhooks when email arrives'),
  }),
  async execute(client, args) {
    return client.post('/agent-inboxes', args);
  },
};

export const listInboxesTool: McpTool = {
  name: 'list_inboxes',
  description: 'List all agent inboxes with their email addresses and configuration.',
  annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  parameters: z.object({}),
  async execute(client) {
    return client.get('/agent-inboxes');
  },
};

// export const deleteInboxTool: McpTool = { ... };

export const readEmailsTool: McpTool = {
  name: 'read_emails',
  description: 'Read emails received by an agent inbox. Returns sender, subject, body, and any extracted OTP/verification codes. Optionally search by meaning.',
  annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID to read emails from'),
    page: z.number().optional().describe('Page number (default 1)'),
    limit: z.number().optional().describe('Results per page (default 20, max 100)'),
    search: z.string().optional().describe('Semantic search query — find emails by meaning, not just keywords'),
  }),
  async execute(client, args) {
    const params = new URLSearchParams();
    params.set('page', String(args.page || 1));
    params.set('limit', String(args.limit || 20));
    if (args.search) params.set('search', args.search as string);
    return client.get(`/agent-inboxes/${args.inboxId}/emails?${params.toString()}`);
  },
};

export const getEmailTool: McpTool = {
  name: 'get_email',
  description: 'Get a single email by its ID, including full body and attachment metadata.',
  annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID the email belongs to'),
    emailId: z.string().describe('Email ID to retrieve'),
  }),
  async execute(client, args) {
    return client.get(`/agent-inboxes/${args.inboxId}/emails/${args.emailId}`);
  },
};

export const extractOtpTool: McpTool = {
  name: 'extract_otp',
  description: 'Search an agent inbox for the latest verification code (OTP, 2FA, magic link, etc.) from a specific sender. Useful for automated account verification flows.',
  annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID to search'),
    fromAddress: z.string().optional().describe('Filter by sender email address'),
  }),
  async execute(client, args) {
    const result = await client.get(`/agent-inboxes/${args.inboxId}/emails?limit=20`);
    const emails = result.emails || result || [];
    const filtered = args.fromAddress
      ? emails.filter((e: any) => e.fromAddress?.toLowerCase().includes((args.fromAddress as string).toLowerCase()))
      : emails;
    const withOtp = filtered.filter((e: any) => e.parsedOtp);
    if (withOtp.length === 0) return { found: false, message: 'No OTP found in recent emails' };
    const latest = withOtp[0];
    return { found: true, code: latest.parsedOtp, from: latest.fromAddress, subject: latest.subject, receivedAt: latest.receivedAt };
  },
};

export const sendAsAgentTool: McpTool = {
  name: 'send_as_agent',
  description: 'Reply to an email as an agent inbox. Sends from the inbox address and maintains thread context.',
  annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID to send from'),
    emailId: z.string().describe('Email ID to reply to'),
    text: z.string().optional().describe('Plain text body of the reply'),
    html: z.string().optional().describe('HTML body of the reply'),
  }),
  async execute(client, args) {
    return client.post(`/agent-inboxes/${args.inboxId}/emails/${args.emailId}/reply`, { text: args.text, html: args.html });
  },
};

// Thread tools — conversation management (coming soon)
// export const listThreadsTool: McpTool = { ... };
// export const getThreadTool: McpTool = { ... };
// export const markEmailReadTool: McpTool = { ... };

export const allTools: McpTool[] = [
  sendEmailTool,
  emailLogsTool,
  listWorkflowsTool,
  createWorkflowTool,
  activateWorkflowTool,
  createInboxTool,
  listInboxesTool,
  deleteInboxTool,
  readEmailsTool,
  getEmailTool,
  extractOtpTool,
  sendAsAgentTool,
];
