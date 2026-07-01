# Slack Email Bridge

Forward important incoming emails to Slack — without setting up webhooks or Zapier.

## Setup

The SendCore Slack app can handle this directly:

```bash
# Install the Slack app
# https://usesendcore.com/slack
```

But you can also do it manually with an agent inbox and workflow.

## Prompt Examples

### Forward urgent emails

> Monitor my support inbox. If any email contains "urgent" or "critical" in the subject, send me a Slack message with the sender and subject.

### Daily email roundup in Slack

> At 9am every day, read my inbox and post a summary to the #emails Slack channel.

### Alert on specific senders

> If I get an email from my CEO, immediately DM me on Slack with the full message.

## Combined with Workflows

> Create a workflow: when an email arrives in my support inbox, if the subject contains "bug" or "outage", send a Slack webhook and tag @oncall.
