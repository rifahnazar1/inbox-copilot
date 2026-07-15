/**
 * Knowledge Base Retrieval Engine
 * Used in n8n Code node: "Retrieve FAQ Articles"
 *
 * Input:  classification object from AI classifier
 * Output: top matching FAQ articles for the drafter prompt
 */

const faq = $input.first().json.faq;
const classification = $input.first().json.classification;

const CONFIDENCE_BOOST_EXACT = 0.15;
const MAX_ARTICLES = 3;

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function scoreArticle(article, queryTokens, category) {
  let score = 0;

  const titleTokens = tokenize(article.title);
  const keywordTokens = (article.keywords || []).flatMap((k) => tokenize(k));
  const allTokens = [...titleTokens, ...keywordTokens];

  for (const qt of queryTokens) {
    if (allTokens.includes(qt)) score += 2;
    if (allTokens.some((t) => t.includes(qt) || qt.includes(t))) score += 1;
  }

  if (category && article.id.startsWith(category.slice(0, 4))) {
    score += 3;
  }

  return score;
}

const queryTokens = [
  ...tokenize(classification.summary),
  ...(classification.keywords || []).flatMap((k) => tokenize(k)),
];

const allArticles = [];
for (const [catKey, catData] of Object.entries(faq.categories)) {
  for (const article of catData.articles) {
    allArticles.push({
      ...article,
      category: catKey,
      category_label: catData.label,
      relevance_score: scoreArticle(article, queryTokens, catKey),
    });
  }
}

const ranked = allArticles
  .sort((a, b) => b.relevance_score - a.relevance_score)
  .slice(0, MAX_ARTICLES);

const formatted = ranked.map((a) => ({
  id: a.id,
  title: a.title,
  answer: a.answer,
  category: a.category_label,
  relevance_score: a.relevance_score,
  escalate_if: a.escalate_if,
}));

const hasEscalationTrigger = ranked.some((a) =>
  (a.escalate_if || []).some((trigger) => {
    const body = ($input.first().json.email_body || '').toLowerCase();
    return body.includes(trigger.toLowerCase());
  })
);

return [{
  json: {
    ...$input.first().json,
    retrieved_articles: formatted,
    articles_found: formatted.length,
    top_relevance_score: ranked[0]?.relevance_score || 0,
    kb_escalation_trigger: hasEscalationTrigger,
    retrieved_articles_text: formatted
      .map((a) => `### ${a.id}: ${a.title}\n${a.answer}`)
      .join('\n\n'),
  },
}];
