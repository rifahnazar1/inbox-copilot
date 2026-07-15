#!/usr/bin/env node

/**
 * Local pipeline simulator — runs the full classify → retrieve → draft → route
 * logic without n8n or API keys. Uses rule-based fallback for demo purposes.
 *
 * Usage: node scripts/simulate-pipeline.js [scenario-id]
 * Example: node scripts/simulate-pipeline.js demo-001
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const faq = JSON.parse(fs.readFileSync(path.join(ROOT, 'knowledge-base/faq.json'), 'utf8'));
const scenarios = JSON.parse(fs.readFileSync(path.join(ROOT, 'sample-emails/demo-scenarios.json'), 'utf8'));

const THRESHOLDS = { auto_draft: 0.75, escalate_below: 0.50, sentiment: -0.6 };

function classify(email) {
  const body = (email.body || '').toLowerCase();
  const subject = (email.subject || '').toLowerCase();
  const combined = `${subject} ${body}`;

  let category = 'other';
  let sentiment_score = 0;
  let escalation_required = false;
  let escalation_reason = null;

  if (/buy cheap|click here|followers|unsubscribe from this list/.test(combined)) {
    category = 'spam';
  } else if (/refund|charged|billing|invoice|payment|subscription/.test(combined)) {
    category = 'billing';
  } else if (/crash|bug|error|freeze|not working|blank screen/.test(combined)) {
    category = 'bug';
  } else if (/invite|integration|export|how do i|feature/.test(combined)) {
    category = 'product';
  } else if (/login|password|delete account|email change/.test(combined)) {
    category = 'account';
  }

  if (/lawyer|chargeback|worst|garbage|unacceptable|filing/.test(combined)) {
    sentiment_score = -0.8;
    escalation_required = true;
    escalation_reason = 'Negative sentiment + escalation keywords';
  } else if (/frustrated|waiting|asap|blocking/.test(combined)) {
    sentiment_score = -0.4;
  } else if (/thanks|great|love/.test(combined)) {
    sentiment_score = 0.6;
  }

  if (/refund.*\$[1-9]\d{2,}|chargeback|gdpr|lawyer|legal/.test(combined)) {
    escalation_required = true;
    escalation_reason = escalation_reason || 'Hard escalation rule matched';
  }

  const priority = category === 'bug' && /blocking|asap/.test(combined) ? 'P2'
    : escalation_required ? 'P2'
    : category === 'spam' ? 'P4'
    : 'P3';

  return {
    category,
    priority,
    sentiment_score,
    sentiment_label: sentiment_score < -0.6 ? 'angry' : sentiment_score < -0.2 ? 'frustrated' : 'neutral',
    confidence: category === 'spam' ? 0.99 : category === 'other' ? 0.3 : 0.85,
    escalation_required,
    escalation_reason,
    customer_name: email.from?.split('@')[0]?.replace('.', ' ') || null,
    summary: `Customer inquiry about ${category}`,
    keywords: combined.match(/\b\w{4,}\b/g)?.slice(0, 5) || [],
  };
}

function retrieveArticles(classification, emailBody) {
  const queryTokens = (classification.keywords || []).map(k => k.toLowerCase());
  const results = [];

  for (const [catKey, catData] of Object.entries(faq.categories)) {
    for (const article of catData.articles) {
      let score = 0;
      const tokens = [
        ...article.title.toLowerCase().split(/\s+/),
        ...(article.keywords || []).flatMap(k => k.toLowerCase().split(/\s+/)),
      ];
      for (const qt of queryTokens) {
        if (tokens.some(t => t.includes(qt) || qt.includes(t))) score += 2;
      }
      if (catKey === classification.category) score += 3;
      results.push({ ...article, relevance_score: score });
    }
  }

  return results.sort((a, b) => b.relevance_score - a.relevance_score).slice(0, 3);
}

function draftReply(email, classification, articles) {
  if (classification.category === 'spam') {
    return { reply_body: null, confidence: 0.99, requires_human_review: false };
  }

  const top = articles[0];
  if (!top || top.relevance_score === 0) {
    return {
      reply_subject: `Re: ${email.subject}`,
      reply_body: 'Thank you for reaching out. A support agent will review your message and respond shortly.',
      confidence: 0.2,
      requires_human_review: true,
      articles_used: [],
      suggested_internal_note: 'No FAQ match — manual reply needed',
    };
  }

  const name = classification.customer_name || 'there';
  return {
    reply_subject: `Re: ${email.subject}`,
    reply_body: `Hi ${name},\n\nThank you for contacting us! ${top.answer}\n\nIf you need further help, just reply to this email.\n\nBest,\nThe Acme SaaS Support Team`,
    confidence: top.relevance_score >= 5 ? 0.92 : 0.65,
    requires_human_review: top.relevance_score < 3,
    articles_used: articles.map(a => a.id),
    suggested_internal_note: `Matched ${top.id} (score: ${top.relevance_score})`,
  };
}

function route(classification, draft, emailBody) {
  if (classification.category === 'spam') return { route: 'dismiss', reason: 'Spam detected' };
  if (classification.escalation_required) return { route: 'escalate', reason: classification.escalation_reason };
  if (classification.sentiment_score < THRESHOLDS.sentiment) return { route: 'escalate', reason: `Sentiment ${classification.sentiment_score}` };
  if (draft.requires_human_review || draft.confidence < THRESHOLDS.escalate_below) return { route: 'escalate', reason: `Low confidence ${draft.confidence}` };
  return { route: 'draft_for_approval', reason: `Confidence ${draft.confidence}` };
}

function runScenario(scenario) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  ${scenario.id}: ${scenario.label}`);
  console.log(`${'═'.repeat(60)}`);
  console.log(`  From: ${scenario.from}`);
  console.log(`  Subject: ${scenario.subject}`);

  const classification = classify(scenario);
  const articles = retrieveArticles(classification, scenario.body);
  const draft = draftReply(scenario, classification, articles);
  const decision = route(classification, draft, scenario.body);

  console.log(`\n  ┌─ Classification ─────────────────────────────`);
  console.log(`  │ Category:    ${classification.category}`);
  console.log(`  │ Priority:    ${classification.priority}`);
  console.log(`  │ Sentiment:   ${classification.sentiment_label} (${classification.sentiment_score})`);
  console.log(`  │ Escalate:    ${classification.escalation_required}`);
  console.log(`  └──────────────────────────────────────────────`);

  console.log(`\n  ┌─ Knowledge Retrieval ────────────────────────`);
  articles.forEach(a => console.log(`  │ ${a.id}: ${a.title} (score: ${a.relevance_score})`));
  console.log(`  └──────────────────────────────────────────────`);

  if (draft.reply_body) {
    console.log(`\n  ┌─ Draft Reply (confidence: ${draft.confidence}) ────`);
    console.log(`  │ ${draft.reply_body.split('\n').join('\n  │ ')}`);
    console.log(`  └──────────────────────────────────────────────`);
  }

  const icon = decision.route === 'escalate' ? '🚨' : decision.route === 'dismiss' ? '🗑️' : '✅';
  console.log(`\n  ${icon} ROUTE: ${decision.route.toUpperCase()} — ${decision.reason}`);

  if (scenario.expected) {
    const match = decision.route === scenario.expected.route;
    console.log(`  ${match ? '✓' : '✗'} Expected route: ${scenario.expected.route}`);
  }
}

const targetId = process.argv[2];
const toRun = targetId ? scenarios.filter(s => s.id === targetId) : scenarios;

if (targetId && toRun.length === 0) {
  console.error(`Scenario "${targetId}" not found. Available: ${scenarios.map(s => s.id).join(', ')}`);
  process.exit(1);
}

console.log('Inbox Copilot — Pipeline Simulator');
console.log(`Running ${toRun.length} scenario(s)...`);

toRun.forEach(runScenario);
console.log(`\n${'═'.repeat(60)}`);
console.log('  Done. Import workflows into n8n for live AI-powered runs.');
console.log(`${'═'.repeat(60)}\n`);
