import { z } from 'zod';
import { SendCoreClient } from '../client.js';

export interface McpTool {
  name: string;
  description: string;
  parameters: z.ZodObject<any>;
  execute: (client: SendCoreClient, args: Record<string, unknown>) => Promise<any>;
}

export const sendEmailTool: McpTool = {
  name: 'send_email',
  description: 'Send a transactional email. Recipient sees your verified from address. Returns the sent message status.',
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
  parameters: z.object({
    page: z.number().optional().describe('Page number (default 1)'),
    limit: z.number().optional().describe('Results per page (default 20, max 100)'),
  }),
  async execute(client, args) {
    return client.get(`/emails/logs?page=${args.page || 1}&limit=${args.limit || 20}`);
  },
};

export const listDomainsTool: McpTool = {
  name: 'list_domains',
  description: 'List all verified and pending sending domains for your account. Shows verification status.',
  parameters: z.object({}),
  async execute(client) {
    return client.get('/domains');
  },
};

export const addDomainTool: McpTool = {
  name: 'add_domain',
  description: 'Add a new sending domain. After adding, use get_dns_records to get the DNS records needed for verification.',
  parameters: z.object({
    domain: z.string().describe('The domain name to add (e.g. example.com)'),
  }),
  async execute(client, args) {
    return client.post('/domains', { name: args.domain });
  },
};

export const getDnsRecordsTool: McpTool = {
  name: 'get_dns_records',
  description: 'Get DNS records (SPF, DKIM, DMARC) needed to verify a domain. Configure these in your DNS provider.',
  parameters: z.object({
    domainId: z.string().describe('The domain ID returned from list_domains or add_domain'),
  }),
  async execute(client, args) {
    return client.get(`/domains/${args.domainId}/dns`);
  },
};

export const createCampaignTool: McpTool = {
  name: 'create_campaign',
  description: 'Create a new marketing campaign (broadcast). Creates as draft — use send_campaign to send it.',
  parameters: z.object({
    name: z.string().describe('Campaign name'),
    subject: z.string().optional().describe('Email subject line'),
    content: z.string().optional().describe('HTML content of the campaign'),
    listIds: z.array(z.string()).optional().describe('Audience list IDs to send to'),
  }),
  async execute(client, args) {
    return client.post('/organizations/broadcasts', {
      name: args.name,
      subject: args.subject,
      content: args.content,
      listIds: args.listIds,
    });
  },
};

export const sendCampaignTool: McpTool = {
  name: 'send_campaign',
  description: 'Send a campaign immediately to its targeted audience.',
  parameters: z.object({
    campaignId: z.string().describe('The campaign ID from create_campaign'),
  }),
  async execute(client, args) {
    return client.post(`/organizations/broadcasts/${args.campaignId}/send`);
  },
};

export const createAudienceListTool: McpTool = {
  name: 'create_audience_list',
  description: 'Create a new audience/list for contacts.',
  parameters: z.object({
    name: z.string().describe('Name of the audience list'),
  }),
  async execute(client, args) {
    return client.post('/organizations/audience/lists', { name: args.name });
  },
};

export const addContactTool: McpTool = {
  name: 'add_contact',
  description: 'Add a contact to an audience list.',
  parameters: z.object({
    email: z.string().email().describe('Contact email address'),
    listId: z.string().describe('Audience list ID to add the contact to'),
    firstName: z.string().optional().describe('Contact first name'),
    lastName: z.string().optional().describe('Contact last name'),
  }),
  async execute(client, args) {
    return client.post('/organizations/audience/contacts', {
      email: args.email,
      firstName: args.firstName,
      lastName: args.lastName,
      listIds: [args.listId],
    });
  },
};

export const listWorkflowsTool: McpTool = {
  name: 'list_workflows',
  description: 'List all automation workflows. Shows status (ACTIVE, DRAFT, PAUSED), trigger type, and execution count.',
  parameters: z.object({}),
  async execute(client) {
    return client.get('/organizations/workflows');
  },
};

export const activateWorkflowTool: McpTool = {
  name: 'activate_workflow',
  description: 'Activate a workflow so it starts running on its trigger conditions.',
  parameters: z.object({
    workflowId: z.string().describe('Workflow ID to activate'),
  }),
  async execute(client, args) {
    return client.post(`/organizations/workflows/${args.workflowId}/activate`);
  },
};

export const pauseWorkflowTool: McpTool = {
  name: 'pause_workflow',
  description: 'Pause a running workflow. Stops new executions but preserves existing state.',
  parameters: z.object({
    workflowId: z.string().describe('Workflow ID to pause'),
  }),
  async execute(client, args) {
    return client.post(`/organizations/workflows/${args.workflowId}/pause`);
  },
};

// ─── Agent Inbox Tools ─────────────────────────

export const createInboxTool: McpTool = {
  name: 'create_inbox',
  description: 'Create a new agent inbox. Returns an email address that your AI agent can receive email at. Optionally set a webhook URL to be notified of incoming email.',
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
  parameters: z.object({}),
  async execute(client) {
    return client.get('/agent-inboxes');
  },
};

export const deleteInboxTool: McpTool = {
  name: 'delete_inbox',
  description: 'Delete an agent inbox and all its stored emails.',
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID to delete'),
  }),
  async execute(client, args) {
    return client.delete(`/agent-inboxes/${args.inboxId}`);
  },
};

export const readEmailsTool: McpTool = {
  name: 'read_emails',
  description: 'Read emails received by an agent inbox. Returns sender, subject, body, and any extracted OTP/verification codes. Optionally search by meaning.',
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
  description: 'Get a single email by its ID, including full body content and any attachments.',
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID'),
    emailId: z.string().describe('Email ID to retrieve'),
  }),
  async execute(client, args) {
    return client.get(`/agent-inboxes/${args.inboxId}/emails/${args.emailId}`);
  },
};

export const extractOtpTool: McpTool = {
  name: 'extract_otp',
  description: 'Search an agent inbox for the latest verification code (OTP, 2FA, magic link, etc.) from a specific sender. Useful for automated account verification flows.',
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
  description: 'Send an email FROM an agent inbox. The recipient sees the inbox email address as the sender. Useful for two-way conversations where the agent needs to reply under its own identity.',
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID to send from'),
    to: z.union([z.string().email(), z.array(z.string().email())]).describe('Recipient email address(es)'),
    subject: z.string().describe('Email subject line'),
    body: z.string().describe('Email body (plain text or HTML)'),
    threadId: z.string().optional().describe('Thread ID to attach this reply to (maintains conversation continuity)'),
  }),
  async execute(client, args) {
    return client.post(`/agent-inboxes/${args.inboxId}/send`, args);
  },
};

export const listThreadsTool: McpTool = {
  name: 'list_threads',
  description: 'List conversation threads in an agent inbox. Each thread groups related emails. Shows subject, message count, last activity, and read status.',
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID'),
    page: z.number().optional().describe('Page number (default 1)'),
    limit: z.number().optional().describe('Results per page (default 20, max 100)'),
  }),
  async execute(client, args) {
    return client.get(`/agent-inboxes/${args.inboxId}/threads?page=${args.page || 1}&limit=${args.limit || 20}`);
  },
};

export const getThreadTool: McpTool = {
  name: 'get_thread',
  description: 'Get a full conversation thread with all its emails, chronologically ordered. Use threadId from list_threads.',
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID'),
    threadId: z.string().describe('Thread ID to retrieve'),
  }),
  async execute(client, args) {
    return client.get(`/agent-inboxes/${args.inboxId}/threads/${args.threadId}`);
  },
};

export const markEmailReadTool: McpTool = {
  name: 'mark_email_read',
  description: 'Mark an email as read in an agent inbox.',
  parameters: z.object({
    inboxId: z.string().describe('Inbox ID'),
    emailId: z.string().describe('Email ID to mark as read'),
  }),
  async execute(client, args) {
    return client.post(`/agent-inboxes/${args.inboxId}/emails/${args.emailId}/read`);
  },
};

export const allTools: McpTool[] = [
  sendEmailTool,
  emailLogsTool,
  listDomainsTool,
  addDomainTool,
  getDnsRecordsTool,
  createCampaignTool,
  sendCampaignTool,
  createAudienceListTool,
  addContactTool,
  listWorkflowsTool,
  activateWorkflowTool,
  pauseWorkflowTool,
  createInboxTool,
  listInboxesTool,
  deleteInboxTool,
  readEmailsTool,
  getEmailTool,
  extractOtpTool,
  sendAsAgentTool,
  listThreadsTool,
  getThreadTool,
  markEmailReadTool,
];
