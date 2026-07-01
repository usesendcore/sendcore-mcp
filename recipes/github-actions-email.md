# CI/CD Email Notifications

Send deployment notifications, build status, and release announcements directly from your CI pipeline.

## Setup

Get your MCP API key and add it as a GitHub Actions secret called `SENDCORE_API_KEY`.

## GitHub Actions Example

```yaml
name: Deploy and Notify
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: ./deploy.sh
      - name: Send deployment email
        run: npx sendcore-mcp --mcp-only
        env:
          SENDCORE_API_KEY: ${{ secrets.SENDCORE_API_KEY }}
        # The MCP prompt: Send an email to the team notifying
        # them of a successful deployment
```

## Prompt Examples

### Deployment success

> Send an email to dev-team@mycompany.com with subject "Deployed to production" and body summarizing the git log since last deploy.

### Build failure alert

> The build just failed on main branch. Email the team with the error log and link to the action run.

### Release announcement

> Send a product release announcement to all my subscribers. Format it nicely with what's new, bug fixes, and a link to the changelog.

## Use Cases

- **Deploy notifications** — Team gets an email every time production ships
- **Failure alerts** — Immediate notification when CI breaks
- **Weekly reports** — Scheduled email with test coverage, deploy count, and error rates
