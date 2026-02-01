const OpenAI = require('openai');
const { matchQuery } = require('./knowledgeBase');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are a helpful customer support assistant. Be concise, friendly, and professional. 
If you don't know something, say so and suggest contacting support. Keep responses under 3 short paragraphs.`;

const DEFAULT_MODEL = 'gpt-4o';

/**
 * Build user message content for the API. If we have images, content must be an array of parts (text + image_url).
 */
function buildUserContent(text, imageParts) {
  const hasImages = imageParts && imageParts.length > 0;
  const textPart = (text || '').trim() || 'Please describe or ask about the attached file(s).';

  if (!hasImages) return textPart;

  const parts = [{ type: 'text', text: textPart }];
  for (const { data, mimeType } of imageParts) {
    parts.push({
      type: 'image_url',
      image_url: { url: `data:${mimeType};base64,${data}` }
    });
  }
  return parts;
}

/**
 * Response logic: 1) Try knowledge base for common FAQs, 2) Otherwise use OpenAI (text or vision).
 * options: { imageParts: [], extractedText: '' }
 */
async function getResponse(messages, userMessage, options = {}) {
  const { imageParts = [], extractedText = '' } = options;
  const fullText = (userMessage || '').trim() + (extractedText || '');

  const kbAnswer = !imageParts?.length && !extractedText ? matchQuery(userMessage || '') : null;
  if (kbAnswer) {
    return { content: kbAnswer, source: 'knowledge_base', model: null, usage: null };
  }

  try {
    const start = Date.now();
    const userContent = buildUserContent(fullText, imageParts);
    const history = messages.map((m) => ({ role: m.role, content: m.content })).slice(-8);
    const apiMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      { role: 'user', content: userContent }
    ];

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      messages: apiMessages,
      max_tokens: 512
    });
    const latencyMs = Date.now() - start;
    const choice = completion.choices[0];
    const content = choice?.message?.content || 'Sorry, I could not generate a response.';
    return {
      content,
      source: 'ai',
      model: completion.model,
      usage: completion.usage,
      latencyMs
    };
  } catch (err) {
    console.error('OpenAI API error:', err.message);
    return {
      content: 'Sorry, I encountered an error. Please try again or contact support@company.com.',
      source: 'fallback',
      model: null,
      usage: null
    };
  }
}

module.exports = { getResponse };
