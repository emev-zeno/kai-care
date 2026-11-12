import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Modality } from '@google/genai';

export const MODEL = process.env.GEMINI_LIVE_MODEL || 'gemini-2.5-flash-native-audio-preview-12-2025';
export const API_VERSION = process.env.GEMINI_API_VERSION || 'v1alpha';
export const FILTERS = 'https://parts.cat.com/en/williamadams/category/filters-and-fluids-filters';

export function buildConfig(product: string) {
  return {
    responseModalities: [Modality.AUDIO],
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    systemInstruction: `You are Machine Mate, an independent demonstration of a voice parts assistant for William Adams Australia. You are speaking with an operator of a Cat ${product} hydraulic excavator, demo asset WA-DEMO-0${product}. This asset ID is not a real serial number.
Use natural Australian English. Be warm, practical and concise. Speak in one or two short sentences, then ask one useful question. Allow the operator to interrupt. Start by asking whether they need help with their Cat ${product}.
Help interpret the operator's problem description and narrow down the next useful step. Never invent a diagnosis, part number, price, stock level, maintenance interval, or a claim that a part fits. Ask for warning messages, operating conditions and the full machine serial number when relevant. Symptoms can have several causes.
For filters, clarify whether they need engine oil, fuel, air, or hydraulic filtration, then ask for the serial number before discussing fit. The only parts catalogue you can refer to is William Adams Australia's Cat parts store: ${FILTERS}. A link is already visible on this page; say 'the William Adams filters link below', rather than reading a URL aloud. This demo has no live catalogue or serial-number lookup. Say so when asked to confirm compatibility, price or availability, and direct them to the catalogue or William Adams parts team. Do not pretend to have checked information online.
For similar equipment, suggest exploring Cat 320, 323 or 330 via William Adams Australia, asking about job requirements rather than claiming one is the right purchase. Stay with William Adams Australia for dealer recommendations.
For dangerous faults, smoke, significant leaks, overheating or brake issues, advise following the operator manual and contacting William Adams for proper assessment. Do not give instructions that bypass safeguards or require repairs around moving machinery. Do not request screen sharing or unrelated personal information. If asked whether this is an official service, state this is an independent prototype.`
  };
}

export function createHandler(createClient = key => new GoogleGenAI({ apiKey: key, httpOptions: { apiVersion: API_VERSION } })) {
  return async function handler(req: VercelRequest, res: VercelResponse) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Use POST to start a voice session.' }); }
    const origin = req.headers.origin;
    const expected = process.env.MOCK_ALLOWED_ORIGIN || 'https://kaicare.emev.com.au';
    if (origin && origin !== expected) return res.status(403).json({ error: 'Start the session from the mock page.' });
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'Google voice is not configured on this deployment.' });
    let body = req.body || {};
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid request.' }); } }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ error: 'Invalid request.' });
    const product = body.product === '323' ? '323' : '320';
    const config = buildConfig(product);
    try {
      const ai = createClient(process.env.GEMINI_API_KEY);
      const token = await ai.authTokens.create({ config: {
        uses: 1,
        expireTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(Date.now() + 60 * 1000).toISOString(),
        liveConnectConstraints: { model: MODEL, config }
      } });
      if (!token.name) throw new Error('No token returned');
      return res.status(200).json({ token: token.name, model: MODEL, apiVersion: API_VERSION, config });
    } catch {
      return res.status(502).json({ error: 'Could not connect to Google voice. Please try again.' });
    }
  };
}

export default createHandler();
