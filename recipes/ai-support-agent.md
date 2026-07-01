# AI Customer Support Agent

Give your AI the ability to read, triage, and reply to customer emails — automatically.

## How It Works

1. Create an agent inbox that forwards incoming support emails
2. Your AI reads new emails as they arrive
3. Based on content, your AI drafts and sends replies
4. Threading keeps entire conversations in context

## Setup

```bash
# 1. Create an inbox
npx sendcore-mcp --mcp-only
```

Then tell your AI:

> Create an agent inbox called "Customer Support" with a webhook that notifies me when email arrives.

Your AI calls `create_inbox` and returns an email address like `support@agents.usesendcore.com`.

Publish this address as your support contact.

## Prompt Examples

### Check for new emails

> Check my Customer Support inbox for any new emails from the last hour. Summarize each one.

### Reply to a customer

> There's an email from john@example.com about a billing issue. Read it, then reply explaining our refund policy and offer a 30-day credit.

### Triage and prioritize

> Read all unread emails in my support inbox. Sort them by urgency: account issues first, then billing, then feature requests.

### Extract and verify

> Did Acme Corp send a verification code? Find it and tell me the code.

## Use Cases

- **24/7 auto-replies** for common questions (pricing, hours, status)
- **Triage bots** that route emails to the right team member
- **Onboarding assistants** that send setup instructions to new customers
