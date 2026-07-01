# Auto OTP Verification

Automatically extract verification codes, magic links, and one-time passwords from incoming email.

## The Problem

Services send verification codes to your email. Manually finding them is tedious. Your AI can do it in one command.

## Setup

Create an agent inbox and use it wherever services ask for your email address:

> Create an inbox called "Verifications" and give me the email address.

Your AI calls `create_inbox` and returns an address like `verifications@agents.usesendcore.com`.

Use this address for account signups, password resets, and 2FA.

## Prompt Examples

### Get a code

> Check my Verifications inbox for a code from Google. What is it?

Your AI calls `extract_otp` and returns the code instantly.

### Wait for a code

> I just requested a password reset for Acme Corp. Wait 10 seconds, then check my inbox for the reset code.

### Verify and respond

> Find the latest verification code from my bank and tell me the sender, code, and time received.

## How It Works

The `extract_otp` tool searches for common OTP patterns:
- Keywords like "password", "verification code", "OTP", "2FA", "magic link"
- Numeric codes wrapped in asterisks or preceded by "is" / ":"
- Period-separated digits followed by capital letters

## Use Cases

- **Automated account setup** — Create accounts and verify them without manual steps
- **Password reset flows** — Request a reset and extract the link automatically
- **2FA code retrieval** — Get codes without picking up your phone
- **Multi-account management** — Handle verifications across dozens of services
