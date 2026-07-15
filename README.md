# Inbox Copilot

**AI-powered customer support automation built with n8n, Claude, Gmail, Slack, and Google Sheets.**

Inbox Copilot monitors a support inbox, classifies incoming emails with AI, retrieves answers from a knowledge base, drafts replies, routes them through a human approval gate, and logs everything for analytics. It is designed as a portfolio project that demonstrates real-world AI workflow engineering — not just API glue.

---

## What It Does

```
Gmail Inbox → AI Classifier → FAQ Retrieval → AI Reply Drafter → Route Decision
                                                                      │
                                                    ┌─────────────────┼─────────────────┐
                                                    ▼                 ▼                 ▼
                                              Slack Approval    Slack Escalation    Spam Dismiss
                                                    │                 │
                                                    ▼                 ▼
                                              Google Sheets Ticket Log (analytics)
```

| Capability | How |
|---|---|
| Email triage | Claude classifies category, priority, sentiment |
| Knowledge-grounded replies | FAQ retrieval → draft using only verified articles |
| Human-in-the-loop | Slack approval via emoji reactions before sending |
| Smart escalation | Sentiment, confidence, and hard-rule triggers |
| Full audit trail | Every ticket logged to Google Sheets with metrics |

---

## Quick Start (5 minutes)

```bash
# 1. Clone and enter project
cd inbox-copilot

# 2. Run setup (starts n8n via Docker)
chmod +x scripts/setup.sh
./scripts/setup.sh

# 3. Test the pipeline locally (no API keys needed)
node scripts/simulate-pipeline.js

# 4. Open n8n and import workflows
open http://localhost:5678
# → Import workflows/01-inbox-copilot-main.json
# → Import workflows/02-manual-test-runner.json
# → Import workflows/03-slack-approval-handler.json
```

---

## Project Structure

```
inbox-copilot/
├── docker-compose.yml          # n8n + PostgreSQL
├── .env.example                # All config variables
├── workflows/
│   ├── 01-inbox-copilot-main.json       # Production pipeline
│   ├── 02-manual-test-runner.json       # Test without Gmail
│   └── 03-slack-approval-handler.json   # Slack emoji approvals
├── knowledge-base/
│   ├── faq.json                # 11 FAQ articles across 4 categories
│   └── policies.md             # Refund policy, SLA, escalation matrix
├── prompts/
│   ├── classifier.md           # Email classification prompt
│   ├── drafter.md              # Reply drafting prompt
│   └── escalation-summary.md   # Slack escalation summary prompt
├── lib/                        # Reusable n8n Code node snippets
├── sample-emails/
│   └── demo-scenarios.json     # 6 test scenarios with expected outcomes
├── scripts/
│   ├── setup.sh                # One-command setup
│   └── simulate-pipeline.js    # Local demo without API keys
├── templates/
│   └── ticket-log.csv          # Google Sheets template
└── docs/
    ├── architecture.md
    ├── setup-guide.md
    ├── demo-scenarios.md
    └── interview-talking-points.md
```

---

## Demo Scenarios

Run the local simulator to see all 6 scenarios:

```bash
node scripts/simulate-pipeline.js
```

| Scenario | Expected Route | Why |
|---|---|---|
| Team invite question | Draft for approval | High-confidence FAQ match |
| Double charge refund | Escalate | Chargeback keyword + negative sentiment |
| App crash bug report | Draft for approval | Medium confidence, troubleshooting steps |
| Angry customer + lawyer | Escalate | Sentiment < -0.6 + legal keyword |
| Marketing spam | Dismiss | Spam classification |
| GDPR DPA request | Escalate | No FAQ match, enterprise legal |

---

## Key Design Decisions

**Why human-in-the-loop?** Fully autonomous support replies are a liability. Every draft goes to Slack for approval — this is what production AI systems actually look like.

**Why confidence routing?** Not every email should get the same treatment. High-confidence product questions get fast drafts; low-confidence or angry emails escalate immediately.

**Why knowledge-grounded drafting?** The drafter only uses retrieved FAQ articles, preventing hallucinated policies or refund promises.

**Why Google Sheets logging?** Gives you real metrics for interviews: deflection rate, escalation rate, avg confidence, response time.

---

## Metrics You Can Report

After running demo scenarios, cite these in interviews:

- **Auto-draft rate:** % of tickets that get a draft without escalation
- **Escalation rate:** % routed to human agents
- **Avg confidence score:** Quality signal for draft accuracy
- **Time-to-first-draft:** Seconds from email arrival to Slack notification
- **Cost per ticket:** ~$0.02–0.05 (2 Claude API calls per ticket)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Orchestration | n8n (self-hosted) |
| AI | Claude Sonnet (Anthropic API) |
| Email | Gmail API (OAuth2) |
| Notifications | Slack Bot API |
| Analytics | Google Sheets |
| Knowledge Base | JSON FAQ + optional Notion sync |
| Infrastructure | Docker Compose (n8n + PostgreSQL) |

---

## Documentation

- [Architecture Deep Dive](docs/architecture.md) — system design, data flow, node-by-node breakdown
- [Setup Guide](docs/setup-guide.md) — step-by-step credential and integration setup
- [Demo Scenarios](docs/demo-scenarios.md) — walkthrough for portfolio demos
- [Interview Talking Points](docs/interview-talking-points.md) — how to present this project

---

## License

MIT — use freely for portfolio and learning.
