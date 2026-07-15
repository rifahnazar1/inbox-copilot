# Architecture

## System Overview

Inbox Copilot is an event-driven AI workflow system. Each incoming support email triggers a pipeline of classification, knowledge retrieval, reply drafting, routing, and logging. The system is designed around three principles:

1. **AI assists, humans decide** — no reply is sent without approval
2. **Grounded responses** — drafts use only verified FAQ content
3. **Measurable outcomes** — every decision is logged for analytics

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        INBOX COPILOT SYSTEM                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────┐    ┌──────────────┐    ┌──────────────┐              │
│  │  Gmail   │───▶│  n8n Engine  │───▶│   Claude AI  │              │
│  │  Inbox   │    │  (Orchestr.) │    │  (Classify + │              │
│  │          │◀───│              │◀───│   Draft)     │              │
│  └──────────┘    └──────┬───────┘    └──────────────┘              │
│                         │                                           │
│              ┌──────────┼──────────┐                                │
│              ▼          ▼          ▼                                │
│        ┌─────────┐ ┌────────┐ ┌──────────┐                        │
│        │  Slack  │ │ Sheets │ │ FAQ JSON │                        │
│        │ Approve │ │  Log   │ │ Knowledge│                        │
│        │Escalate │ │Metrics │ │   Base   │                        │
│        └─────────┘ └────────┘ └──────────┘                        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow (Per Ticket)

```
1. TRIGGER     Gmail polls inbox every minute for unread emails
               Filter: is:unread -label:processed-by-copilot

2. NORMALIZE   Extract plain text, generate ticket ID (TKT-XXXX)
               Output: { ticket_id, from_email, subject, email_body, ... }

3. CLASSIFY    Claude API call #1
               Input: email content + classification prompt
               Output: { category, priority, sentiment, confidence, escalation_required }

4. SPAM CHECK  If category === "spam" → label + dismiss (skip AI drafting)

5. RETRIEVE    Keyword-match against FAQ JSON knowledge base
               Score articles by relevance to classification keywords
               Return top 3 articles

6. DRAFT       Claude API call #2
               Input: email + retrieved FAQ articles + drafting prompt
               Output: { reply_body, confidence, articles_used, requires_human_review }

7. ROUTE       Decision engine applies thresholds:
               ┌─ escalation_required → ESCALATE
               ├─ sentiment < -0.6    → ESCALATE
               ├─ confidence < 0.50    → ESCALATE
               ├─ KB escalation trigger → ESCALATE
               ├─ hard rules (legal, chargeback) → ESCALATE
               └─ else                 → DRAFT FOR APPROVAL

8. NOTIFY      Post to appropriate Slack channel:
               • #support-triage (drafts for approval)
               • #support-escalations (urgent cases)

9. LOG         Append row to Google Sheets ticket log

10. MARK       Add "processed-by-copilot" label to Gmail message
```

## Workflow Breakdown (Node by Node)

### Workflow 1: Main Pipeline (17 nodes)

| # | Node | Type | Purpose |
|---|------|------|---------|
| 1 | Gmail Trigger | Trigger | Poll inbox every minute |
| 2 | Normalize Email | Code | Extract text, generate ticket ID |
| 3 | AI Classifier | HTTP Request | Claude API — classify email |
| 4 | Parse Classification | Code | Extract JSON from LLM response |
| 5 | Is Spam? | IF | Branch spam vs legitimate |
| 6 | Label as Spam | Gmail | Tag and skip |
| 7 | Retrieve FAQ Articles | Code | Keyword search against FAQ |
| 8 | AI Reply Drafter | HTTP Request | Claude API — draft reply |
| 9 | Parse Draft Reply | Code | Extract JSON from LLM response |
| 10 | Route Decision Engine | Code | Apply confidence/sentiment rules |
| 11 | Route Switch | Switch | Branch escalate vs approval |
| 12 | Slack — Escalation Alert | Slack | Post to #support-escalations |
| 13 | Slack — Draft for Approval | Slack | Post to #support-triage |
| 14 | Log to Google Sheets | Google Sheets | Append ticket row |
| 15 | Mark Email Processed | Gmail | Add processed label |
| 16 | Log Spam to Sheets | Google Sheets | Log dismissed spam |

### Workflow 2: Manual Test Runner (4 nodes)

Runs 3 demo scenarios through the classifier without Gmail connected. Use this to verify Claude credentials and prompt quality.

### Workflow 3: Slack Approval Handler (6 nodes)

Webhook listener for Slack emoji reactions:
- ✅ `white_check_mark` → send approved reply via Gmail
- ✏️ `pencil2` → mark as needs_edit
- 🚨 `rotating_light` → escalate

## Confidence Routing Logic

```
                    ┌─────────────────┐
                    │  Route Decision  │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
         ┌─────────┐   ┌──────────┐   ┌─────────┐
         │  SPAM   │   │ ESCALATE │   │  DRAFT  │
         │ dismiss │   │          │   │approval │
         └─────────┘   └──────────┘   └─────────┘

Escalation triggers (any one fires):
  • classification.escalation_required === true
  • sentiment_score < -0.6
  • draft.confidence < 0.50
  • draft.requires_human_review === true
  • KB article escalate_if keyword matched in email body
  • Hard rules: legal, chargeback, fraud, GDPR, harassment
```

## Knowledge Base Design

The FAQ is structured JSON with 4 categories and 11 articles:

```
faq.json
├── billing (3 articles)     — cancel, payment methods, invoices
├── product (3 articles)     — team invites, integrations, export
├── bug (3 articles)         — blank screen, login, sync issues
└── account (2 articles)     — change email, delete account
```

Each article has:
- `keywords[]` — for retrieval matching
- `answer` — the verified response text
- `escalate_if[]` — conditions that force human review

Retrieval uses keyword overlap scoring (not embeddings) for simplicity and transparency. In production, you'd upgrade to vector search (Pinecone, Supabase pgvector).

## Error Handling

| Failure | Fallback |
|---|---|
| Claude API timeout | Classify as "other", escalate |
| JSON parse error | Use fallback classification with escalation_required: true |
| No FAQ match | Draft generic "we'll review" reply, confidence: 0.2, escalate |
| Gmail API error | Workflow retries via n8n default retry |
| Slack post failure | Continue to Sheets logging (don't block pipeline) |

## Security Considerations

- API keys stored in n8n credentials vault (encrypted at rest)
- Gmail OAuth2 with minimal scopes (read + send + modify labels)
- No customer PII stored outside Google Sheets (which you control)
- Slack messages truncate email body to 500 chars
- Workflow JSON exports contain credential IDs, not secrets

## Scaling Notes

This architecture handles ~100 tickets/day on a single n8n instance. For higher volume:

| Bottleneck | Solution |
|---|---|
| Gmail polling (1 min) | Switch to Gmail Push Notifications (Pub/Sub) |
| Sequential Claude calls | Parallelize classify + retrieve (save ~2s) |
| Keyword FAQ search | Upgrade to vector embeddings + Pinecone |
| Single n8n instance | n8n queue mode with Redis + multiple workers |
| Sheets write latency | Batch writes or switch to PostgreSQL |

## Cost Estimate

Per ticket (2 Claude Sonnet calls):
- Classification: ~500 input + 200 output tokens ≈ $0.005
- Drafting: ~1500 input + 500 output tokens ≈ $0.015
- **Total: ~$0.02 per ticket**

At 50 tickets/day → ~$1/day → ~$30/month (AI costs only)
