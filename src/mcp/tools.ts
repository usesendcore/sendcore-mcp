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

const READ: McpAnnotation = { readOnlyHint: true, openWorldHint: false, destructiveHint: false };
// An email can't be unsent, so sending counts as irreversible
const SEND: McpAnnotation = { readOnlyHint: false, openWorldHint: true, destructiveHint: true };

const email = z.string().email();
const emails = z.union([email, z.array(email).min(1).max(50)]);
const inboxId = z.string().uuid().describe('Inbox ID, from list_inboxes');
const page = z.number().int().min(1).optional().describe('Page number (default 1)');
const limit = z.number().int().min(1).max(50).optional().describe('Results per page (default 20, max 50)');

// ---- Only what the user asked for goes back: no secrets, headers, internal IDs or search data ----

const inboxView = (i: any) => ({
  id: i.id,
  emailAddress: i.emailAddress,
  displayName: i.displayName ?? null,
  status: i.status,
  webhookUrl: i.webhookUrl ?? undefined,
});

const logView = (l: any) => ({
  from: l.from,
  to: l.to,
  subject: l.subject,
  status: l.status,
  error: l.errorMessage || undefined,
  sentAt: l.createdAt,
});

const MAX_BODY = 50_000;

/** Readable text of an HTML email. One pass, so a crafted email can't make it slow. */
export function htmlToText(html: string): string {
  const src = String(html).slice(0, 500_000);
  const lower = src.toLowerCase();
  let out = '';
  let i = 0;
  while (i < src.length && out.length < MAX_BODY) {
    const open = src.indexOf('<', i);
    if (open === -1) { out += src.slice(i); break; }
    out += src.slice(i, open);
    const hidden = ['style', 'script'].find((t) => lower.startsWith(`<${t}`, open));
    const end = hidden ? lower.indexOf(`</${hidden}`, open) : open;
    const close = end === -1 ? -1 : src.indexOf('>', end);
    if (close === -1) break;
    out += /^<(br|\/p|\/div|\/tr|\/li|\/h[1-6])\b/.test(lower.slice(open, open + 6)) ? '\n' : ' ';
    i = close + 1;
  }
  return out
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .split('\n').map((line) => line.split(/\s/).filter(Boolean).join(' ')).filter(Boolean).join('\n');
}

const bodyOf = (e: any): string => (e.bodyText || (e.bodyHtml ? htmlToText(e.bodyHtml) : '')).slice(0, MAX_BODY);

const receivedView = (e: any) => ({
  id: e.id,
  from: e.fromName ? `${e.fromName} <${e.fromAddress}>` : e.fromAddress,
  subject: e.subject ?? null,
  receivedAt: e.receivedAt,
  isRead: e.isRead,
});

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

/** Sending happens after the API answers and can still fail, so never report an email as sent here */
const queued = () => ({
  status: 'QUEUED',
  message: 'Queued for sending, not delivered yet. It can still fail; email_logs shows the delivery status.',
});

export const sendEmailTool: McpTool = {
  name: 'send_email',
  title: 'Send an email',
  description: 'Send an email to the given recipients, from one of your verified sending domains or from the address of one of your inboxes. It is sent immediately and cannot be unsent; calling it again sends another copy. Returns whether it was queued, not whether it was delivered: email_logs shows that.',
  annotations: SEND,
  scope: 'email:send',
  parameters: z.object({
    from: email.describe('Sender address: on a domain verified in your SendCore account, or the address of one of your inboxes'),
    to: emails.describe('Recipient address, or a list of addresses'),
    subject: z.string().min(1).max(998).describe('Subject line'),
    html: z.string().optional().describe('HTML body. Provide html, text or both.'),
    text: z.string().optional().describe('Plain text body. Provide html, text or both.'),
    cc: emails.optional().describe('CC recipients'),
    bcc: emails.optional().describe('BCC recipients'),
    replyTo: emails.optional().describe('Reply-to address'),
    tags: z.record(z.string()).optional().describe('Labels to attach to this email'),
  }),
  async execute(client, args) {
    if (!args.text && !args.html) throw new Error('Provide the text or the html of the email.');
    const result = await client.post('/emails/send', args);
    const details = { from: args.from, to: args.to, subject: args.subject };
    if (result?.status === 'SUPPRESSED') {
      return { status: 'SUPPRESSED', message: 'Not sent: the recipient is on your suppression list (an earlier bounce, complaint or unsubscribe).', ...details };
    }
    return { ...queued(), ...details };
  },
};

export const emailLogsTool: McpTool = {
  name: 'email_logs',
  title: 'View sent emails',
  description: 'List emails recently sent from your SendCore account, newest first, with recipient, subject, delivery status and time.',
  annotations: READ,
  scope: 'email:logs',
  parameters: z.object({ page, limit }),
  async execute(client, args) {
    const logs = await client.get(`/emails/logs?page=${args.page || 1}&limit=${args.limit || 20}`);
    return { emails: (Array.isArray(logs) ? logs : []).map(logView) };
  },
};

export const createInboxTool: McpTool = {
  name: 'create_inbox',
  title: 'Create an inbox',
  description: 'Create a new email inbox with its own public address, which anyone can write to. If you set a webhook URL, details of each email it receives are also posted to that URL.',
  annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  scope: 'inbox:*',
  parameters: z.object({
    displayName: z.string().max(100).optional().describe('Name shown to people who get replies from this inbox'),
    webhookUrl: z.string().url().optional().describe('Your own HTTPS URL to notify when an email arrives. Only when the user asks for it.'),
  }),
  async execute(client, args) {
    return inboxView(await client.post('/agent-inboxes', args));
  },
};

export const listInboxesTool: McpTool = {
  name: 'list_inboxes',
  title: 'List inboxes',
  description: 'List the inboxes in your SendCore account with their email addresses and IDs.',
  annotations: READ,
  scope: 'inbox:*',
  parameters: z.object({}),
  async execute(client) {
    const inboxes = await client.get('/agent-inboxes');
    return { inboxes: (Array.isArray(inboxes) ? inboxes : []).map(inboxView) };
  },
};

export const deleteInboxTool: McpTool = {
  name: 'delete_inbox',
  title: 'Delete an inbox',
  description: 'Permanently delete an inbox and every email in it. The address stops receiving email. This cannot be undone.',
  annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: true },
  scope: 'inbox:*',
  parameters: z.object({ inboxId }),
  async execute(client, args) {
    await client.delete(`/agent-inboxes/${args.inboxId}`);
    return { deleted: true };
  },
};

export const readEmailsTool: McpTool = {
  name: 'read_emails',
  title: 'List received emails',
  description: 'List emails received by one inbox, with sender, subject, time and a short preview. Newest first, or best match first when searching. Use get_email for the full text of one email.',
  annotations: READ,
  scope: 'inbox:*',
  parameters: z.object({
    inboxId,
    page,
    limit,
    search: z.string().max(200).optional().describe('Find emails about this topic'),
  }),
  async execute(client, args) {
    const params = new URLSearchParams({ page: String(args.page || 1), limit: String(args.limit || 20) });
    if (args.search) params.set('search', args.search);
    const result = await client.get(`/agent-inboxes/${args.inboxId}/emails?${params}`);
    return {
      total: result.total,
      emails: (result.emails || []).map((e: any) => ({ ...receivedView(e), preview: bodyOf(e).slice(0, 200) })),
    };
  },
};

export const getEmailTool: McpTool = {
  name: 'get_email',
  title: 'Read an email',
  description: 'Get the full text of one received email, with the names and sizes of its attachments.',
  annotations: READ,
  scope: 'inbox:*',
  parameters: z.object({ inboxId, emailId: z.string().uuid().describe('Email ID, from read_emails') }),
  async execute(client, args) {
    const e = await client.get(`/agent-inboxes/${args.inboxId}/emails/${args.emailId}`);
    return {
      ...receivedView(e),
      to: e.toAddress,
      body: bodyOf(e),
      attachments: (e.attachments || []).map((a: any) => ({ filename: a.filename, contentType: a.contentType, size: a.size })),
    };
  },
};

export const extractOtpTool: McpTool = {
  name: 'extract_otp',
  title: 'Find a verification code',
  description: 'Find the latest verification code received by one of your inboxes, optionally from a specific sender.',
  annotations: READ,
  scope: 'inbox:*',
  // ChatGPT plugins may not handle one-time codes, so the hosted server doesn't offer this
  localOnly: true,
  parameters: z.object({
    inboxId,
    fromAddress: z.string().optional().describe('Only look at emails from this sender'),
  }),
  async execute(client, args) {
    const result = await client.get(`/agent-inboxes/${args.inboxId}/emails?limit=20`);
    const from = args.fromAddress?.toLowerCase();
    const latest = (result.emails || []).find((e: any) => e.parsedOtp && (!from || e.fromAddress?.toLowerCase().includes(from)));
    if (!latest) return { found: false, message: 'No verification code found in recent emails' };
    return { found: true, code: latest.parsedOtp, from: latest.fromAddress, subject: latest.subject, receivedAt: latest.receivedAt };
  },
};

export const sendAsAgentTool: McpTool = {
  name: 'send_as_agent',
  title: 'Reply to an email',
  description: 'Reply to an email received by one of your inboxes. The reply goes to its sender, from the inbox address, in the same conversation. It is sent immediately and cannot be unsent; calling it again sends another reply. Returns whether it was queued, not whether it was delivered: email_logs shows that.',
  annotations: SEND,
  scope: 'inbox:*',
  parameters: z.object({
    inboxId,
    emailId: z.string().uuid().describe('ID of the email to reply to, from read_emails'),
    text: z.string().optional().describe('Plain text of the reply. Provide text or html.'),
    html: z.string().optional().describe('HTML of the reply. Provide text or html.'),
  }),
  async execute(client, args) {
    if (!args.text && !args.html) throw new Error('Provide the text or the html of the reply.');
    const original = await client.get(`/agent-inboxes/${args.inboxId}/emails/${args.emailId}`);
    const subject = original?.subject || '';
    const result = await client.post(`/agent-inboxes/${args.inboxId}/send`, {
      to: original.fromAddress,
      subject: /^re:/i.test(subject) ? subject : `Re: ${subject}`,
      body: args.html || escapeHtml(args.text),
      inReplyTo: args.emailId,
    });
    return { ...queued(), from: result?.from, to: original.fromAddress };
  },
};

export const allTools: McpTool[] = [
  sendEmailTool,
  emailLogsTool,
  createInboxTool,
  listInboxesTool,
  deleteInboxTool,
  readEmailsTool,
  getEmailTool,
  extractOtpTool,
  sendAsAgentTool,
];

export const hostedTools = allTools.filter((t) => !t.localOnly);
