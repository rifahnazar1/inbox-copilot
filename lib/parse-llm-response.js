/**
 * Parse LLM JSON Response
 * Used in n8n Code node after each AI call
 * Handles markdown fencing and malformed JSON gracefully
 */

const raw = $input.first().json;
const text = raw.content?.[0]?.text
  || raw.choices?.[0]?.message?.content
  || raw.text
  || raw.output
  || '';

function extractJSON(str) {
  const cleaned = str
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

const parsed = extractJSON(text);

if (!parsed) {
  return [{
    json: {
      ...raw,
      parse_error: true,
      raw_llm_output: text,
      fallback: {
        category: 'other',
        confidence: 0.0,
        escalation_required: true,
        escalation_reason: 'Failed to parse AI response',
        summary: 'Parse error — requires human review',
      },
    },
  }];
}

return [{
  json: {
    ...raw,
    parsed,
    parse_error: false,
  },
}];
