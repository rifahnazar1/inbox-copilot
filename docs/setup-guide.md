# Setup Guide

Complete step-by-step instructions to get Inbox Copilot running.

**Estimated time:** 45–60 minutes (mostly credential setup)

---

## Prerequisites

- Docker Desktop installed and running
- A Google account (for Gmail + Sheets)
- An Anthropic API key ([console.anthropic.com](https://console.anthropic.com))
- A Slack workspace where you can create apps
- Node.js 18+ (for local simulator only)

---

## Step 1: Start n8n

```bash
cd inbox-copilot
cp .env.example .env
chmod +x scripts/setup.sh
./scripts/setup.sh
```

Open http://localhost:5678 and create your n8n account (first visit only).

---

## Step 2: Import Workflows

In n8n:
1. Click the **⋮** menu (top right) → **Import from File**
2. Import all three files from `workflows/`:
   - `01-inbox-copilot-main.json`
   - `02-manual-test-runner.json`
   - `03-slack-approval-handler.json`

---

## Step 3: Configure Anthropic API Credential

1. In n8n, go to **Credentials** → **Add Credential**
2. Search for **Header Auth**
3. Configure:
   - **Name:** `Anthropic API Key`
   - **Header Name:** `x-api-key`
   - **Header Value:** your Anthropic API key (`sk-ant-...`)
4. Save

Test: Open workflow "Manual Test Runner" → click **Test Workflow** → check that classification results appear.

---

## Step 4: Configure Gmail OAuth2

### 4a. Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. Enable APIs: **Gmail API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Application type: **Web application**
6. Authorized redirect URIs: `http://localhost:5678/rest/oauth2-credential/callback`
7. Copy Client ID and Client Secret

### 4b. n8n Credential

1. In n8n → **Credentials** → **Add Credential** → **Gmail OAuth2**
2. Paste Client ID and Client Secret
3. Click **Sign in with Google** → authorize your support inbox account
4. Name it: `Gmail — Support Inbox`

### 4c. Create Gmail Labels

In Gmail, create two labels:
- `processed-by-copilot`
- `spam-copilot`

Note the label IDs (visible in Gmail URL when you click the label) and update the workflow nodes if needed.

---

## Step 5: Configure Slack Bot

### 5a. Create Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps) → **Create New App** → **From scratch**
2. Name: `Inbox Copilot`
3. Add **Bot Token Scopes:**
   - `chat:write`
   - `channels:read`
   - `reactions:read`
4. Install to workspace → copy **Bot User OAuth Token** (`xoxb-...`)

### 5b. Create Channels

Create two Slack channels:
- `#support-triage` — for draft approvals
- `#support-escalations` — for urgent cases

Invite the Inbox Copilot bot to both channels.

### 5c. n8n Credential

1. In n8n → **Credentials** → **Add Credential** → **Slack API**
2. Paste the Bot Token
3. Name it: `Slack Bot`

### 5d. Slack Events (for Approval Handler)

1. In your Slack app → **Event Subscriptions** → Enable
2. Request URL: your n8n webhook URL (shown on the "Slack Approval Handler" workflow's Webhook node after activation)
3. Subscribe to bot event: `reaction_added`
4. Save

---

## Step 6: Configure Google Sheets

### 6a. Create the Spreadsheet

1. Go to [Google Sheets](https://sheets.google.com) → create new spreadsheet
2. Name it: `Inbox Copilot — Ticket Log`
3. Import `templates/ticket-log.csv` as the first sheet
4. Rename the sheet tab to: `Ticket Log`
5. Copy the Spreadsheet ID from the URL:
   `https://docs.google.com/spreadsheets/d/THIS_IS_THE_ID/edit`

### 6b. Update .env

```bash
GOOGLE_SHEETS_ID=paste-your-spreadsheet-id-here
```

Restart n8n to pick up the new env var:
```bash
docker compose down && docker compose up -d
```

### 6c. n8n Credential

1. In n8n → **Credentials** → **Add Credential** → **Google Sheets OAuth2**
2. Use the same Google Cloud project from Step 4
3. Enable **Google Sheets API** in Cloud Console
4. Authorize and name it: `Google Sheets`

---

## Step 7: Link Credentials to Workflows

Open each workflow and update the credential references on every node that shows "CONFIGURE_ME". Match them to the credentials you created:

| Node | Credential Name |
|---|---|
| Gmail Trigger, Label as Spam, Mark Processed | Gmail — Support Inbox |
| AI Classifier, AI Reply Drafter | Anthropic API Key |
| Slack — Escalation, Slack — Draft | Slack Bot |
| Log to Google Sheets, Log Spam | Google Sheets |

---

## Step 8: Test End-to-End

### Test 1: Local Simulator (no credentials needed)
```bash
node scripts/simulate-pipeline.js
```
Verify all 6 scenarios produce expected routes.

### Test 2: AI Classifier (needs Anthropic key)
1. Open "Manual Test Runner" workflow
2. Click **Test Workflow**
3. Check output: each scenario should have a `classification` object

### Test 3: Live Email (needs all credentials)
1. Send a test email to your support inbox
2. Activate the main workflow (toggle in top right)
3. Wait ~1 minute for Gmail trigger
4. Check:
   - Slack channel for notification
   - Google Sheets for new row
   - Gmail for "processed-by-copilot" label

---

## Step 9: Activate for Production

1. Open "Inbox Copilot — Main Pipeline"
2. Toggle **Active** (top right switch)
3. Monitor executions in n8n's execution log

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Gmail trigger not firing | Check OAuth token hasn't expired; re-authorize in credentials |
| Claude returns malformed JSON | Check prompt format; the Parse nodes have fallback handling |
| Slack messages not posting | Verify bot is invited to the channel; check channel name matches |
| Sheets append fails | Verify GOOGLE_SHEETS_ID env var; check sheet tab name is "Ticket Log" |
| "CONFIGURE_ME" errors | Link credentials on each node in the workflow |
| n8n won't start | Check Docker is running; `docker compose logs n8n` for errors |

---

## Optional: Notion Knowledge Base Sync

To sync the FAQ to Notion instead of using local JSON:

1. Create a Notion database with columns: Title, Category, Answer, Keywords
2. Import the FAQ articles from `knowledge-base/faq.json`
3. Add a Notion API credential in n8n
4. Replace the "Retrieve FAQ Articles" Code node with a Notion query node

This is a nice upgrade for the portfolio but not required for the initial build.
