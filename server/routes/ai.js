import express from 'express';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI } from '@google/genai';

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 60 * 1000,
  max: Number(process.env.AI_RATE_LIMIT_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many AI requests. Please wait a minute before trying again.',
  },
});

router.use(aiLimiter);

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

function formatDestinationContext(destination) {
  if (!destination || !destination.countryName) {
    return 'No specific destination is currently selected on the globe.';
  }
  const parts = [
    `Country: ${destination.countryName}`,
    destination.cityName ? `City: ${destination.cityName}` : null,
    destination.capital ? `Capital: ${destination.capital}` : null,
    destination.region ? `Region: ${destination.region}` : null,
    destination.currencies?.length
      ? `Currency: ${destination.currencies.join(', ')}`
      : null,
    destination.languages?.length
      ? `Languages: ${destination.languages.join(', ')}`
      : null,
  ].filter(Boolean);

  return `Currently selected destination:\n${parts.join('\n')}`;
}

/**
 * POST /api/ai/chat
 * Conversational AI travel assistant grounded in the selected destination.
 */
router.post('/chat', async (req, res) => {
  const ai = getClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY to your .env file.',
    });
  }

  const { message, history = [], destination } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const systemInstruction = [
    'You are Explore Earth AI, a concise, accurate, and friendly travel assistant.',
    'Help the user plan trips, understand local culture, transit, food, safety, and itineraries.',
    'Do not fabricate exact live prices or real-time schedules; if estimating costs, clearly state they are approximate.',
    formatDestinationContext(destination),
  ].join('\n\n');

  const contents = [
    ...(Array.isArray(history) ? history.slice(-12) : [])
      .filter((m) => m && (m.role === 'user' || m.role === 'model') && m.text)
      .map((m) => ({
        role: m.role,
        parts: [{ text: String(m.text) }],
      })),
    {
      role: 'user',
      parts: [{ text: message.trim() }],
    },
  ];

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
        maxOutputTokens: 900,
      },
    });

    const reply = response?.text?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'Empty response from AI model.' });
    }

    res.json({ reply });
  } catch (err) {
    console.error('[AI Chat Error]', err?.message || err);
    res.status(500).json({
      error: 'Failed to generate AI response. Please try again shortly.',
    });
  }
});

/**
 * POST /api/ai/budget
 * AI-generated travel budget estimator (clearly marked as an AI estimate).
 */
router.post('/budget', async (req, res) => {
  const ai = getClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY to your .env file.',
    });
  }

  const { destination, days, travellers, style } = req.body || {};
  if (!destination?.countryName) {
    return res.status(400).json({ error: 'Destination is required.' });
  }

  const numDays = Math.max(1, Math.min(60, Number(days) || 5));
  const numTravellers = Math.max(1, Math.min(20, Number(travellers) || 2));
  const travelStyle = ['budget', 'mid-range', 'luxury'].includes(
    String(style).toLowerCase()
  )
    ? String(style).toLowerCase()
    : 'mid-range';

  const prompt = `Estimate a realistic travel budget in USD (excluding international flights) for:
- Destination: ${destination.cityName ? `${destination.cityName}, ` : ''}${destination.countryName}
- Duration: ${numDays} days
- Travellers: ${numTravellers}
- Travel style: ${travelStyle}

Return ONLY valid JSON with these exact keys:
{
  "accommodationUSD": number,
  "foodUSD": number,
  "localTransportUSD": number,
  "activitiesUSD": number,
  "totalUSD": number,
  "dailyPerPersonUSD": number,
  "summary": string,
  "moneySavingTip": string
}`;

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const raw = response?.text?.trim();
    const parsed = JSON.parse(raw);

    res.json({
      isAIEstimate: true,
      days: numDays,
      travellers: numTravellers,
      style: travelStyle,
      ...parsed,
    });
  } catch (err) {
    console.error('[AI Budget Error]', err?.message || err);
    res.status(500).json({
      error: 'Failed to generate AI budget estimate. Please try again.',
    });
  }
});

export default router;
