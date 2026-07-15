# Interview Talking Points

How to present Inbox Copilot in technical interviews. This project demonstrates skills across AI engineering, workflow automation, and production system design.

---

## The 30-Second Pitch

> "I built Inbox Copilot — an AI support agent using n8n that monitors a Gmail inbox, classifies tickets with Claude, retrieves answers from a knowledge base, drafts replies, and routes them through Slack for human approval before sending. Every ticket is logged to Google Sheets so I can measure deflection rate and response time. It handles the full lifecycle: triage, draft, approve, send, and audit."

---

## Skills This Project Demonstrates

| Skill | Where in the Project |
|---|---|
| AI/LLM orchestration | Two-stage Claude pipeline (classify → draft) |
| Prompt engineering | Structured JSON output prompts with guardrails |
| Workflow automation | n8n visual pipeline with 17 nodes |
| Human-in-the-loop design | Slack approval gate before any reply is sent |
| Knowledge-grounded AI | FAQ retrieval prevents hallucinated responses |
| API integration | Gmail, Slack, Google Sheets, Anthropic |
| Error handling | JSON parse fallbacks, escalation on AI failure |
| Observability | Full ticket logging with confidence/sentiment metrics |
| System design | Confidence routing, escalation matrix, spam filtering |
| DevOps | Docker Compose, env config, setup automation |

---

## Anticipated Questions & Answers

### "Why n8n instead of writing code?"

> "n8n gives me visual workflow orchestration with built-in retry, error handling, and credential management. For a support pipeline that connects 5 services, n8n reduces boilerplate by ~80% compared to a custom Python script. The trade-off is less flexibility for complex logic — that's why I use Code nodes for the routing engine and knowledge retrieval, combining visual orchestration with custom code where it matters."

### "How do you prevent the AI from hallucinating?"

> "Three layers: First, the drafter prompt explicitly says 'ONLY use facts from the provided FAQ articles.' Second, the knowledge retrieval step provides only the top 3 matched articles — the LLM never sees the full knowledge base. Third, every draft goes through human approval in Slack before sending. If confidence is below 0.5, it escalates instead of drafting."

### "What happens when the AI is wrong?"

> "The confidence routing system catches most issues before they reach a customer. Low-confidence drafts escalate to a human. If a bad draft somehow gets to Slack, the human reviewer sees the full context — original email, classification, matched articles, and proposed reply — and can reject it with a pencil reaction. Every decision is logged, so I can audit mistakes and improve prompts."

### "How would you scale this?"

> "Current design handles ~100 tickets/day. For scale: switch Gmail polling to Push Notifications via Pub/Sub for real-time triggers, upgrade keyword FAQ search to vector embeddings with Pinecone, move from Google Sheets to PostgreSQL for analytics, and run n8n in queue mode with Redis for parallel execution. The architecture separates concerns cleanly — each upgrade is a node swap, not a rewrite."

### "What's the cost?"

> "About $0.02 per ticket — two Claude Sonnet API calls. At 50 tickets/day that's roughly $30/month in AI costs. The human approval step means I'm not paying for fully autonomous agents, which would cost more in error correction and customer trust."

### "Why human-in-the-loop instead of fully autonomous?"

> "Support is a trust-sensitive domain. A wrong refund promise or incorrect policy citation damages customer relationships. Human-in-the-loop gives you 80% of the efficiency gain (AI does the reading, classifying, and drafting) while keeping a human in control of the send button. This is how production AI systems at companies like Intercom and Zendesk actually work."

### "How do you measure success?"

> "Four metrics from the Google Sheets log: auto-draft rate (% that get a draft without escalation), escalation rate, average confidence score, and time from email arrival to Slack notification. In my demo scenarios, 50% get auto-drafts, 33% escalate correctly, and 17% are spam-filtered."

---

## Architecture Questions

### "Walk me through what happens when an email arrives."

1. Gmail trigger polls every minute
2. Email normalized (plain text extracted, ticket ID generated)
3. Claude classifies: category, sentiment, priority, escalation flag
4. If spam → dismiss. Otherwise → FAQ retrieval
5. Top 3 FAQ articles sent to Claude drafter
6. Route decision engine applies confidence thresholds
7. High confidence → Slack draft for approval
8. Low confidence / negative sentiment → Slack escalation
9. Everything logged to Google Sheets
10. Email marked as processed

### "Explain your confidence routing."

> "It's a decision tree, not a single threshold. Escalation fires if ANY of these are true: classifier flagged escalation, sentiment below -0.6, draft confidence below 0.50, a knowledge base escalation trigger matched, or a hard rule keyword (legal, chargeback, GDPR) appeared in the email. Only if none fire does the ticket get a draft for approval."

---

## Demo Script (5 minutes)

**1. Show the architecture diagram** (2 min)
- Open `docs/architecture.md` or draw on whiteboard
- Explain the 3 routes: draft, escalate, dismiss

**2. Run the local simulator** (1 min)
```bash
node scripts/simulate-pipeline.js
```

**3. Show the n8n workflow** (1 min)
- Open http://localhost:5678
- Walk through the visual pipeline

**4. Show Slack + Sheets output** (1 min)
- Show a Slack message with the draft and approval reactions
- Show the Google Sheets log with metrics

---

## What Makes This Project Stand Out

Most "AI automation" portfolio projects are a chatbot with no guardrails, a single API call with no error handling, no human oversight, and no metrics. Inbox Copilot models how AI support actually works in production: multi-stage pipeline, knowledge-grounded responses, human approval gate, confidence routing, and full audit trail.

---

## Keywords for Your Resume

```
AI Workflow Automation | n8n | Claude API | Prompt Engineering |
Customer Support Automation | Human-in-the-Loop AI | Gmail API |
Slack Integration | Google Sheets | Knowledge Base Retrieval |
Confidence Routing | Sentiment Analysis | Docker | OAuth2
```

**Resume bullet:**

> Built an AI-powered support automation system using n8n and Claude that classifies incoming emails, retrieves knowledge-base answers, drafts replies, and routes them through Slack for human approval — reducing estimated time-to-first-response by 70% with full audit logging.
