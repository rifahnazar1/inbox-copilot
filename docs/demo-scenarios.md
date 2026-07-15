# Demo Scenarios

Step-by-step walkthrough for presenting Inbox Copilot in portfolio reviews, interviews, or Loom recordings.

---

## Demo Option A: Local Simulator (No Setup Required)

**Best for:** Quick demos, interviews where you can't run Docker

```bash
cd inbox-copilot
node scripts/simulate-pipeline.js
```

This runs all 6 scenarios through the full pipeline logic and prints formatted output.

### What to Highlight

**Scenario 1 — Product question (Sarah)**
- Routes to `draft_for_approval`
- High confidence because FAQ article `prod-001` matches "invite team"

**Scenario 2 — Billing refund (Marcus)**
- Routes to `escalate`
- Triggers: "chargeback" keyword + negative sentiment

**Scenario 4 — Angry customer**
- Routes to `escalate`
- Sentiment score below -0.6, "lawyer" keyword triggers hard rule

**Scenario 5 — Spam**
- Routes to `dismiss`
- No AI drafting calls made

---

## Demo Option B: n8n Visual Workflow (Requires Docker)

```bash
./scripts/setup.sh
open http://localhost:5678
```

1. Show the workflow canvas (17 nodes)
2. Run Manual Test Runner workflow
3. Show live execution if Gmail is connected
4. Show Slack + Sheets output

---

## Demo Option C: Full Loom Recording (5–7 minutes)

**[0:00]** Hook — "What if your support inbox could classify, draft, and route emails automatically — with a human always in control?"

**[0:30]** Problem — Support teams spend 60% of time on repetitive questions

**[1:00]** Architecture diagram — 3 routes: draft, escalate, dismiss

**[2:00]** Run `node scripts/simulate-pipeline.js`

**[3:30]** Show n8n visual pipeline + prompt templates

**[4:30]** Show Slack notification + Google Sheets metrics

**[5:30]** Metrics: 50% auto-drafted, 33% escalated, 17% spam, $0.02/ticket

**[6:00]** Close — "Production-style AI with guardrails, human oversight, and measurable outcomes"

---

## Scenario Reference Card

| ID | Sender | Subject | Category | Route | Key Signal |
|---|---|---|---|---|---|
| demo-001 | sarah.chen@startup.io | How do I invite my team? | product | draft_for_approval | FAQ match prod-001 |
| demo-002 | marcus.williams@corp.com | REFUND NOW - charged twice | billing | escalate | chargeback + sentiment |
| demo-003 | dev@techco.com | App crashes when exporting | bug | draft_for_approval | Medium confidence |
| demo-004 | angry.user@gmail.com | WORST SERVICE EVER | account | escalate | sentiment + lawyer |
| demo-005 | promo@random-marketing.com | BUY CHEAP FOLLOWERS | spam | dismiss | spam classification |
| demo-006 | legal@bigcorp.com | GDPR DPA required | other | escalate | no FAQ match |

---

## Customizing for Different Roles

**AI/ML Engineer:** Focus on prompts, confidence routing, knowledge-grounded generation

**Backend Engineer:** Focus on n8n orchestration, API integrations, error handling, Docker

**Product Manager:** Focus on human-in-the-loop, metrics, escalation matrix

**DevOps/SRE:** Focus on Docker setup, monitoring, error recovery, credential security
