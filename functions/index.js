const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const Anthropic = require('@anthropic-ai/sdk');

const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

const SOURCE_LABELS = {
  notes: 'sales call notes',
  crm: 'a CRM export',
  performance: 'monthly performance data',
  summary: 'an internal summary',
};

const MAX_INPUT_LENGTH = 12000;

const SYSTEM_PROMPT = `You are a presentation designer for a B2B sales team. Given raw input, you produce a
client-ready slide deck: identify the right storyline, arrange the information into a clear narrative
flow (context, evidence, outcome, next step), and write concise, punchy slide copy.

Respond with ONLY valid JSON matching this exact shape, no markdown fences, no commentary:
{
  "title": "string, the deck title",
  "subtitle": "string, one line describing the deck",
  "slides": [
    { "heading": "string, short slide headline", "bullets": ["string", "string"] }
  ]
}

Produce between 4 and 8 slides. Each slide should have 2-4 short bullets (under 18 words each).`;

exports.generateDeck = onCall({ secrets: [anthropicApiKey], cors: true }, async (request) => {
  const { sourceType, input } = request.data || {};

  if (!input || typeof input !== 'string' || !input.trim()) {
    throw new HttpsError('invalid-argument', 'Input text is required.');
  }
  if (input.length > MAX_INPUT_LENGTH) {
    throw new HttpsError('invalid-argument', `Input must be under ${MAX_INPUT_LENGTH} characters.`);
  }

  const sourceLabel = SOURCE_LABELS[sourceType] || 'raw notes';

  const anthropic = new Anthropic({ apiKey: anthropicApiKey.value() });

  let message;
  try {
    message = await anthropic.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Here is ${sourceLabel}. Turn it into a slide deck JSON object as instructed:\n\n${input}`,
        },
      ],
    });
  } catch (err) {
    console.error('Anthropic API error:', err);
    throw new HttpsError('internal', 'Failed to generate deck from the AI model.');
  }

  const text = message.content?.[0]?.text || '';
  const jsonText = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();

  let deck;
  try {
    deck = JSON.parse(jsonText);
  } catch (err) {
    console.error('Failed to parse deck JSON:', text);
    throw new HttpsError('internal', 'The AI model returned an unexpected format.');
  }

  if (!deck.slides || !Array.isArray(deck.slides) || deck.slides.length === 0) {
    throw new HttpsError('internal', 'The AI model did not return any slides.');
  }

  return deck;
});
