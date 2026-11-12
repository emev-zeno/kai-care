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

Speech followed by silence sends the question automatically. Stalled capture recovers automatically; microphone troubleshooting controls have been removed from the demo. Replies before a live session remain labelled **TEXT DEMO**.

Parts links are scoped to William Adams Australia. The prototype cannot verify live stock, prices or serial-number fitment. Before starting a live session, text interactions use the scripted demonstration.

### Public resource connection

The voice assistant can now call `/api/mock-resources` to retrieve fixed, public William Adams pages for parts/filters, service, S·O·S, VisionLink, equipment and Cat Central. Source cards show the relevant dealer link, public-page retrieval time and the information available. Pages are cached for five minutes; if retrieval fails, a dated reviewed reference is clearly labelled. No arbitrary URL fetching, account login, private telemetry or live fitment/stock/pricing API is provided.

Ask “What oil sampling support does William Adams offer?” or “Show me the service support options.” Resource shortcuts also work without starting voice. The assistant can prepare an editable, local service-enquiry draft and a link to the actual William Adams form. Nothing is submitted automatically. Serial numbers and warning codes are retained only when present in the operator’s chat.

### Spoken filter references

`/api/mock-parts` returns real, reviewed Cat manufacturer-reference names and part numbers for engine oil, fuel, air and return-hydraulic filtration. The model calls `lookup_filter_parts` and is instructed to read the name and part number aloud before discussing the link or fitment caveat. Oil/fuel/air cards also perform this lookup without voice.

Demo variants are explicitly labelled: Cat 320/ZBN and Cat 323/YBL. A supplied 323/RAZ prefix is also covered with its separate inline-screen exclusion. Other prefixes return no match. These mappings come from Caterpillar’s public 320/320 GC/323 guide, with identities reviewed against public Cat product pages on 13 November 2026. Runtime attempts refresh the guide and product titles; blocked pages use a dated reviewed reference, rather than pretending to have a live catalogue. `fitmentConfirmed` is always false, and prices and stock are never inferred. Ordering links stay with William Adams Australia.

Build with `npm run build`. On Node 24+, run `node --test tests/mock-*.test.mjs` for token scoping, playback, microphone lifecycle and transcript checks.

