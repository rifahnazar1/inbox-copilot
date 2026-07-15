/**
 * Ticket ID Generator & Email Normalizer
 * Used in n8n Code node: "Normalize Incoming Email"
 */

const email = $input.first().json;

function generateTicketId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TKT-${ts}-${rand}`;
}

function extractPlainText(htmlOrText) {
  if (!htmlOrText) return '';
  if (!htmlOrText.includes('<')) return htmlOrText.trim();
  return htmlOrText
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

const plainBody = extractPlainText(email.textPlain || email.snippet || email.text || '');
const fromEmail = email.from?.value?.[0]?.address || email.from || '';
const fromName = email.from?.value?.[0]?.name || '';
const subject = email.subject || '(no subject)';

return [{
  json: {
    ticket_id: generateTicketId(),
    message_id: email.id || email.messageId,
    thread_id: email.threadId,
    from_email: fromEmail,
    from_name: fromName,
    subject,
    email_body: plainBody,
    received_at: new Date().toISOString(),
    raw_snippet: (email.snippet || '').substring(0, 200),
  },
}];
