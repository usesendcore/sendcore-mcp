# Launch Post Draft

## Hacker News / Reddit

**Title:** Give your AI an email inbox — open-source MCP server

I built an open-source MCP server that lets Claude, ChatGPT, and any AI agent send and receive emails.

It works like this:

1. Create an inbox (gets a real email address)
2. Tell your AI: "Read my inbox for verification codes" or "Send a welcome email"
3. Done.

```bash
npx sendcore-mcp
```

Why this matters: Email is still how the world communicates, but AI agents have been locked out. Every SaaS sends email. Every service uses email for auth. Every customer emails support.

Now your AI can participate in all of it.


**7 pre-built recipes:**
- AI support agent that reads and replies to emails
- Auto OTP/verification code extraction
- Daily email digest generator
- AI-curated newsletter sender
- Slack-email bridge
- CI/CD email notifications
- Customer feedback collector

Built with the Model Context Protocol. Works with Claude Desktop, ChatGPT, Cursor, Copilot, and any MCP host.

Open source (MIT): https://github.com/usesendcore/sendcore-mcp
Docs + recipes: https://usesendcore.com/ai-agents

## Product Hunt

**Tagline:** Email infrastructure for AI agents

**Description:** The first email platform built specifically for AI agents. Give Claude, ChatGPT, or any MCP-compatible AI the ability to send and receive emails — through natural language.

No API wrappers. No webhook plumbing. One command: `npx sendcore-mcp`

**Key differentiators:**
- Agent inboxes with real email addresses
- Semantic search (find emails by meaning)
- Auto OTP/verification code extraction
- Thread-aware conversations
- Custom domains for sending

**Call to action:** Try it free at https://usesendcore.com
