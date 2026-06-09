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
    activateWorkflowTool,
    pauseWorkflowTool,
];
//# sourceMappingURL=tools.js.map