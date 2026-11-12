<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1pBf_3Zs2RyF4UfjKbs8ynw0F4rFz-x9n

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
## William Adams voice concept

The CAT-inspired concept is served at `/mock` and `/mock/`. Each example QR carries its product and asset ID. Google Gemini Live uses the same Kore voice as KaiCare, with a separate machine-support prompt and `/api/mock-token` endpoint using the existing server-side `GEMINI_API_KEY`.

Tap **Start voice conversation**, allow the microphone, and speak naturally. You can interrupt, mute the microphone, type during a session, or end it. Sessions stop after 10 minutes. Microphone audio is streamed to Google; the page keeps the transcript in memory only.

The microphone stays active between replies. Both your speech and the assistant's speech appear in the live transcript. A microphone meter shows capture activity, and the status switches between listening, speaking and reconnecting. Transient connection failures retry automatically with recent conversation context. Mobile capture uses one shared audio context with an AudioWorklet for continuous input; older browsers retain a ScriptProcessor fallback.

Choose the physical input under **Microphone input** if the meter stays flat. **Reconnect microphone** reacquires that device without resetting the conversation. Stalled worklet capture falls back automatically. Speech followed by silence flushes the spoken question to Google; **Send spoken question** provides a manual fallback. No captured sound is reported explicitly. Replies before a live session are labelled **TEXT DEMO** so they cannot be confused with a working Google voice connection.

Parts links are scoped to William Adams Australia. The prototype cannot verify live stock, prices or serial-number fitment. Before starting a live session, text interactions use the scripted demonstration.

Build with `npm run build`. On Node 24+, run `node --test tests/mock-*.test.mjs` for token scoping, playback, microphone lifecycle and transcript checks.

