import { z } from 'zod';
export const sendEmailTool = {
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
export const emailLogsTool = {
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
export const listDomainsTool = {
    name: 'list_domains',
    description: 'List all verified and pending sending domains for your account. Shows verification status.',
    parameters: z.object({}),
    async execute(client) {
        return client.get('/domains');
    },
};
export const addDomainTool = {
    name: 'add_domain',
    description: 'Add a new sending domain. After adding, use get_dns_records to get the DNS records needed for verification.',
    parameters: z.object({
        domain: z.string().describe('The domain name to add (e.g. example.com)'),
    }),
    async execute(client, args) {
        return client.post('/domains', { name: args.domain });
    },
};
export const getDnsRecordsTool = {
    name: 'get_dns_records',
    description: 'Get DNS records (SPF, DKIM, DMARC) needed to verify a domain. Configure these in your DNS provider.',
    parameters: z.object({
        domainId: z.string().describe('The domain ID returned from list_domains or add_domain'),
    }),
    async execute(client, args) {
        return client.get(`/domains/${args.domainId}/dns`);
    },
};
export const createCampaignTool = {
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
export const sendCampaignTool = {
    name: 'send_campaign',
    description: 'Send a campaign immediately to its targeted audience.',
    parameters: z.object({
        campaignId: z.string().describe('The campaign ID from create_campaign'),
    }),
    async execute(client, args) {
        return client.post(`/organizations/broadcasts/${args.campaignId}/send`);
    },
};
export const createAudienceListTool = {
    name: 'create_audience_list',
    description: 'Create a new audience/list for contacts.',
    parameters: z.object({
        name: z.string().describe('Name of the audience list'),
    }),
    async execute(client, args) {
        return client.post('/organizations/audience/lists', { name: args.name });
    },
};
export const addContactTool = {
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
export const listWorkflowsTool = {
    name: 'list_workflows',
    description: 'List all automation workflows. Shows status (ACTIVE, DRAFT, PAUSED), trigger type, and execution count.',
    parameters: z.object({}),
    async execute(client) {
        return client.get('/organizations/workflows');
    },
};
export const activateWorkflowTool = {
    name: 'activate_workflow',
    description: 'Activate a workflow so it starts running on its trigger conditions.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID to activate'),
    }),
    async execute(client, args) {
        return client.post(`/organizations/workflows/${args.workflowId}/activate`);
    },
};
export const pauseWorkflowTool = {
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
export const createInboxTool = {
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
export const listInboxesTool = {
    name: 'list_inboxes',
    description: 'List all agent inboxes with their email addresses and configuration.',
    parameters: z.object({}),
    async execute(client) {
        return client.get('/agent-inboxes');
    },
};
export const deleteInboxTool = {
    name: 'delete_inbox',
    description: 'Delete an agent inbox and all its stored emails.',
    parameters: z.object({
        inboxId: z.string().describe('Inbox ID to delete'),
    }),
    async execute(client, args) {
        return client.delete(`/agent-inboxes/${args.inboxId}`);
    },
};
export const readEmailsTool = {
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
        if (args.search)
            params.set('search', args.search);
        return client.get(`/agent-inboxes/${args.inboxId}/emails?${params.toString()}`);
    },
};
export const getEmailTool = {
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
export const extractOtpTool = {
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
            ? emails.filter((e) => e.fromAddress?.toLowerCase().includes(args.fromAddress.toLowerCase()))
            : emails;
        const withOtp = filtered.filter((e) => e.parsedOtp);
        if (withOtp.length === 0)
            return { found: false, message: 'No OTP found in recent emails' };
        const latest = withOtp[0];
        return { found: true, code: latest.parsedOtp, from: latest.fromAddress, subject: latest.subject, receivedAt: latest.receivedAt };
    },
};
export const sendAsAgentTool = {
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
export const listThreadsTool = {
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
export const getThreadTool = {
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
export const markEmailReadTool = {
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
// ─── Full Workflow Management ───────────────────
export const createWorkflowTool = {
    name: 'create_workflow',
    description: 'Create a new automation workflow. Supports triggers: contact.created, contact.updated, audience.joined, email.opened, email.clicked, email.bounced, broadcast.completed, schedule, manual, webhook.',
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
        const body = {
            name: args.name,
            description: args.description,
            triggerType: args.triggerType,
        };
        if (args.triggerConfig)
            body.triggerConfig = args.triggerConfig;
        if (args.steps)
            body.steps = args.steps;
        return client.post('/organizations/workflows', body);
    },
};
export const getWorkflowTool = {
    name: 'get_workflow',
    description: 'Get a single workflow by ID, including all its steps.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID'),
    }),
    async execute(client, args) {
        return client.get(`/organizations/workflows/${args.workflowId}`);
    },
};
export const updateWorkflowTool = {
    name: 'update_workflow',
    description: 'Update a workflow name, description, trigger type/configuration, or edges.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID'),
        name: z.string().optional().describe('New name'),
        description: z.string().optional().describe('New description'),
        triggerType: z.enum(['contact.created', 'contact.updated', 'audience.joined', 'email.opened', 'email.clicked', 'email.bounced', 'broadcast.completed', 'schedule', 'manual', 'webhook']).optional().describe('Trigger type'),
        triggerConfig: z.record(z.any()).optional().describe('Trigger configuration'),
    }),
    async execute(client, args) {
        const { workflowId, ...body } = args;
        return client.put(`/organizations/workflows/${workflowId}`, body);
    },
};
export const deleteWorkflowTool = {
    name: 'delete_workflow',
    description: 'Delete a workflow and all its executions and steps.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID to delete'),
    }),
    async execute(client, args) {
        return client.delete(`/organizations/workflows/${args.workflowId}`);
    },
};
export const testWorkflowTool = {
    name: 'test_workflow',
    description: 'Test-run a workflow immediately. Optionally provide a contact ID to run against. Returns the execution object.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID'),
        contactId: z.string().optional().describe('Contact ID to run the workflow against'),
    }),
    async execute(client, args) {
        const body = {};
        if (args.contactId)
            body.contactId = args.contactId;
        return client.post(`/organizations/workflows/${args.workflowId}/test`, body);
    },
};
// ─── Step Management ─────────────────────────────
export const addStepTool = {
    name: 'add_step',
    description: 'Add a new step to a workflow. Steps execute in order. Types: send_email, send_template, wait, condition, ai_generate, api_request, add_to_list, remove_from_list, update_contact, trigger_webhook, end.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID'),
        type: z.enum(['send_email', 'send_template', 'wait', 'condition', 'ai_generate', 'api_request', 'add_to_list', 'remove_from_list', 'update_contact', 'trigger_webhook', 'end']).describe('Step type'),
        config: z.record(z.any()).describe('Step configuration (varies by type)'),
        label: z.string().optional().describe('Optional human-readable label'),
        order: z.number().optional().describe('Step order (0-based). Appends to end if not specified'),
    }),
    async execute(client, args) {
        const { workflowId, ...body } = args;
        return client.post(`/organizations/workflows/${workflowId}/steps`, body);
    },
};
export const updateStepTool = {
    name: 'update_step',
    description: 'Update an existing step type, config, label, or order.',
    parameters: z.object({
        stepId: z.string().describe('Step ID to update'),
        type: z.enum(['send_email', 'send_template', 'wait', 'condition', 'ai_generate', 'api_request', 'add_to_list', 'remove_from_list', 'update_contact', 'trigger_webhook', 'end']).optional().describe('New step type'),
        config: z.record(z.any()).optional().describe('New step configuration'),
        label: z.string().optional().describe('New label'),
        order: z.number().optional().describe('New order position'),
    }),
    async execute(client, args) {
        const { stepId, ...body } = args;
        return client.put(`/organizations/workflows/steps/${stepId}`, body);
    },
};
export const deleteStepTool = {
    name: 'delete_step',
    description: 'Delete a step from a workflow.',
    parameters: z.object({
        stepId: z.string().describe('Step ID to delete'),
    }),
    async execute(client, args) {
        return client.delete(`/organizations/workflows/steps/${args.stepId}`);
    },
};
export const reorderStepsTool = {
    name: 'reorder_steps',
    description: 'Reorder steps in a workflow by providing step IDs in the desired order.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID'),
        stepIds: z.array(z.string()).describe('Array of step IDs in the desired execution order'),
    }),
    async execute(client, args) {
        return client.put(`/organizations/workflows/${args.workflowId}/steps/reorder`, { stepIds: args.stepIds });
    },
};
// ─── Execution History ──────────────────────────
export const listExecutionsTool = {
    name: 'list_executions',
    description: 'Get execution history for a workflow. Shows status (RUNNING, COMPLETED, FAILED, PAUSED), timestamps, and current step.',
    parameters: z.object({
        workflowId: z.string().describe('Workflow ID'),
    }),
    async execute(client, args) {
        return client.get(`/organizations/workflows/${args.workflowId}/executions`);
    },
};
export const getExecutionTool = {
    name: 'get_execution',
    description: 'Get detailed execution information including all step logs, inputs, outputs, and errors.',
    parameters: z.object({
        executionId: z.string().describe('Execution ID'),
    }),
    async execute(client, args) {
        return client.get(`/organizations/workflows/executions/${args.executionId}`);
    },
};
// ─── AI Workflow Generation ────────────────────
export const aiGenerateWorkflowTool = {
    name: 'ai_generate_workflow',
    description: 'Generate a complete workflow from a natural language description using AI. Describe what you want the workflow to do, and it will create the workflow with appropriate steps, triggers, and configuration.',
    parameters: z.object({
        prompt: z.string().describe('Natural language description of the workflow you want to create. E.g. "Send a welcome email when a contact joins an audience, wait 3 days, then send a follow-up if they haven\'t opened the first email."'),
    }),
    async execute(client, args) {
        return client.post('/organizations/workflows/ai/generate', { prompt: args.prompt });
    },
};
export const allTools = [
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
    createWorkflowTool,
    getWorkflowTool,
    updateWorkflowTool,
    deleteWorkflowTool,
    testWorkflowTool,
    activateWorkflowTool,
    pauseWorkflowTool,
    addStepTool,
    updateStepTool,
    deleteStepTool,
    reorderStepsTool,
    listExecutionsTool,
    getExecutionTool,
    aiGenerateWorkflowTool,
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
//# sourceMappingURL=tools.js.map