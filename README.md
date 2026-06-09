# SendCore MCP Server

**Email infrastructure for AI agents and applications.**

The SendCore MCP server lets AI agents (Claude, Cursor, Copilot, and any MCP-compatible host) send emails, manage campaigns, handle domains, manage audience contacts, and control automation workflows — directly through natural language.

## Quick Start

```bash
# 1. Generate an MCP API key
# Dashboard → API Keys → Create MCP Key

# 2. Run the MCP server
npx sendcore-mcp
```

Set the `SENDCORE_API_KEY` environment variable, or create a `.env` file:

```bash
SENDCORE_API_KEY=sc_mcp_your_key_here
```

## Claude Desktop Setup

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "sendcore": {
      "command": "npx",
      "args": ["-y", "sendcore-mcp"],
      "env": {
        "SENDCORE_API_KEY": "sc_mcp_your_key_here"
      }
    }
  }
}
```

## Tools

### Email
| Tool | Description |
|------|-------------|
| `send_email` | Send transactional emails |
| `email_logs` | Check recent delivery status |

### Domains
| Tool | Description |
|------|-------------|
| `list_domains` | View verified sending domains |
| `add_domain` | Add a new domain for sending |
| `get_dns_records` | Get DNS records needed for verification |

### Campaigns
| Tool | Description |
|------|-------------|
| `create_campaign` | Create a draft marketing campaign |
| `send_campaign` | Send a campaign immediately |

### Audience
| Tool | Description |
|------|-------------|
| `create_audience_list` | Create a new audience list |
| `add_contact` | Add a contact to an audience list |

### Workflows
| Tool | Description |
|------|-------------|
| `list_workflows` | List automation workflows |
| `activate_workflow` | Activate a workflow |
| `pause_workflow` | Pause a running workflow |

## License

MIT
