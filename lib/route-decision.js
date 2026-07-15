/**
 * Confidence Router
 * Used in n8n Code node: "Route Decision Engine"
 *
 * Determines: dismiss | escalate | draft_for_approval
 */

const data = $input.first().json;
const classification = data.classification;
const draft = data.draft || {};
const faq = data.faq;

const THRESHOLDS = {
  auto_draft: parseFloat($env.CONFIDENCE_AUTO_DRAFT || '0.75'),
  escalate_below: parseFloat($env.CONFIDENCE_ESCALATE_BELOW || '0.50'),
  sentiment_escalate: parseFloat($env.SENTIMENT_ESCALATE_THRESHOLD || '-0.6'),
};

let route = 'draft_for_approval';
let route_reason = '';

if (classification.category === 'spam') {
  route = 'dismiss';
  route_reason = 'Classified as spam';
} else if (classification.escalation_required) {
  route = 'escalate';
  route_reason = classification.escalation_reason || 'Classifier flagged escalation';
} else if (classification.sentiment_score < THRESHOLDS.sentiment_escalate) {
  route = 'escalate';
  route_reason = `Negative sentiment (${classification.sentiment_score})`;
} else if (data.kb_escalation_trigger) {
  route = 'escalate';
  route_reason = 'Knowledge base escalation trigger matched';
} else if (draft.requires_human_review || draft.confidence < THRESHOLDS.escalate_below) {
  route = 'escalate';
  route_reason = `Low draft confidence (${draft.confidence})`;
} else if (draft.confidence >= THRESHOLDS.auto_draft) {
  route = 'draft_for_approval';
  route_reason = `High confidence (${draft.confidence}) — ready for human approval`;
} else {
  route = 'draft_for_approval';
  route_reason = `Medium confidence (${draft.confidence}) — draft needs review`;
}

const alwaysEscalate = faq?.escalation_rules?.always_escalate || [];
const bodyLower = (data.email_body || '').toLowerCase();
for (const trigger of alwaysEscalate) {
  if (bodyLower.includes(trigger.toLowerCase())) {
    route = 'escalate';
    route_reason = `Hard escalation rule: "${trigger}"`;
    break;
  }
}

return [{
  json: {
    ...data,
    route,
    route_reason,
    thresholds_used: THRESHOLDS,
    processed_at: new Date().toISOString(),
  },
}];
