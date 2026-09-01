import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Modality } from '@google/genai';

const MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';
const SYSTEM_INSTRUCTION = `You are Kai, a professional customer support agent at Kai Care.
Your goal is to guide the user through their technical issues.
1. Greet them warmly.
2. Ask what their issue is.
3. Once they explain, ask them to share their screen if they haven't yet so you can see what they see.
4. When you see their screen, guide them step-by-step. Keep your responses concise and conversational for a smooth audio experience.
Note: This session is limited to 10 minutes total.`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server is not configured' });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const authToken = await ai.authTokens.create({
      config: {
        uses: 1,
        newSessionExpireTime: new Date(Date.now() + 3 * 60 * 1000).toISOString(),
        liveConnectConstraints: {
          model: MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
            },
            systemInstruction: SYSTEM_INSTRUCTION,
            outputAudioTranscription: {},
            inputAudioTranscription: {},
          },
        },
      },
    });

    res.status(200).json({ token: authToken.name, model: MODEL });
  } catch (err) {
    console.error('Failed to mint Live API token:', err);
    res.status(502).json({ error: 'Failed to start session' });
  }
}
