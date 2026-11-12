// Same Gemini Live audio approach and Kore voice as KaiCare.
let session = null, input = null, output = null, stream = null, source = null;
let processor = null, silent = null, timer = null, connecting = false, muted = false;
let generation = 0, nextAudioTime = 0, userText = '', modelText = '';
let userBubble = null, modelBubble = null;
const playing = new Set();
const $ = s => document.querySelector(s);
const status = text => { $('#liveStatus').textContent = text; };
const active = () => !!session || connecting;

function addTranscript(text, role) {
  const box = document.createElement('div');
  box.className = 'bubble' + (role === 'user' ? ' user' : '');
  if (role !== 'user') { const label = document.createElement('small'); label.textContent = 'MACHINE MATE · LIVE'; box.append(label); }
  const body = document.createElement('div'); body.textContent = text; box.append(body);
  $('#conversation').append(box); scroll(); return body;
}
function scroll() { $('#conversation').scrollTop = $('#conversation').scrollHeight; }
function renderState() {
  $('#liveStart').textContent = connecting ? 'Connecting…' : session ? 'End conversation' : 'Start voice conversation';
  $('#liveMute').hidden = !session;
  $('#liveMute').textContent = muted ? 'Unmute microphone' : 'Mute microphone';
  $('#liveMute').setAttribute('aria-pressed', String(muted));
  $('#liveIndicator').classList.toggle('connected', !!session);
}
function stopAudio() {
  for (const node of playing) { try { node.stop(); } catch {} }
  playing.clear(); nextAudioTime = 0;
}
function pcmToBase64(samples) {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) { const n = Math.max(-1, Math.min(1, samples[i])); pcm[i] = n < 0 ? n * 32768 : n * 32767; }
  const bytes = new Uint8Array(pcm.buffer);
  let binary = ''; for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}
function playChunk(data, mimeType) {
  if (!output || output.state === 'closed') return;
  const binary = atob(data), bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const rate = Number(/rate=(\d+)/.exec(mimeType || '')?.[1]) || 24000;
  const buffer = output.createBuffer(1, Math.floor(bytes.length / 2), rate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) channel[i] = view.getInt16(i * 2, true) / 32768;
  const node = output.createBufferSource(); node.buffer = buffer; node.connect(output.destination);
  playing.add(node); node.onended = () => playing.delete(node);
  nextAudioTime = Math.max(nextAudioTime, output.currentTime);
  node.start(nextAudioTime); nextAudioTime += buffer.duration;
}
function receive(message) {
  const content = message.serverContent;
  if (!content) return;
  if (content.interrupted) { stopAudio(); userText = ''; modelText = ''; userBubble = null; modelBubble = null; }
  for (const part of content.modelTurn?.parts || []) if (part.inlineData?.data) playChunk(part.inlineData.data, part.inlineData.mimeType);
  if (content.inputTranscription?.text) {
    userText += content.inputTranscription.text;
    if (!userBubble) userBubble = addTranscript('', 'user');
    userBubble.textContent = userText; scroll();
  }
  if (content.outputTranscription?.text) {
    modelText += content.outputTranscription.text;
    if (!modelBubble) modelBubble = addTranscript('', 'model');
    modelBubble.textContent = modelText; scroll();
  }
  if (content.turnComplete) { userText = ''; modelText = ''; userBubble = null; modelBubble = null; }
}
async function stop(message = 'Conversation ended. Tap Start to talk again.') {
  generation++; connecting = false; clearTimeout(timer);
  const oldSession = session; session = null;
  if (processor) { processor.onaudioprocess = null; processor.disconnect(); processor = null; }
  source?.disconnect(); source = null; silent?.disconnect(); silent = null;
  stream?.getTracks().forEach(track => track.stop()); stream = null;
  try { oldSession?.close(); } catch {}
  stopAudio();
  const oldInput = input, oldOutput = output; input = null; output = null;
  await Promise.allSettled([oldInput?.close(), oldOutput?.close()]);
  muted = false; renderState(); status(message);
}
async function start() {
  if (active()) { await stop(); return; }
  const myGeneration = ++generation; connecting = true; renderState(); status('Connecting to Google voice…');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access needs a secure browser. Open this page directly in Safari, Chrome or Edge.');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Live audio is unavailable in this browser.');
    // Unlock the output during the actual button tap, before network or permission awaits.
    output = new AC({ sampleRate: 24000 }); input = new AC({ sampleRate: 16000 });
    await Promise.all([output.resume(), input.resume()]);
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    if (myGeneration !== generation) { mic.getTracks().forEach(t => t.stop()); return; }
    stream = mic;
    const [sdk, response] = await Promise.all([
      import('https://esm.sh/@google/genai@1.40.0'),
      fetch('/api/mock-token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: $('#model').textContent.trim() }), signal: AbortSignal.timeout(20000) })
    ]);
    if (myGeneration !== generation) return;
    if (!response.ok) { let error; try { error = (await response.json()).error; } catch {} throw new Error(error || 'Voice could not start. Please retry shortly.'); }
    const info = await response.json();
    const ai = new sdk.GoogleGenAI({ apiKey: info.token, httpOptions: { apiVersion: info.apiVersion } });
    const connected = await ai.live.connect({ model: info.model, config: info.config, callbacks: {
      onmessage: message => { if (myGeneration === generation) receive(message); },
      onerror: () => { if (myGeneration === generation) void stop('The voice connection failed. Tap Start to retry.'); },
      onclose: event => {
        if (myGeneration !== generation) return;
        const reason = String(event?.reason || '');
        const message = /prepayment|credits.*depleted|billing/i.test(reason)
          ? 'Google voice credits are depleted. The demo owner needs to top up the Google AI Studio project, then try again.'
          : /quota|resource.exhausted|rate.limit/i.test(reason)
            ? 'Google voice has reached its usage limit. Please try again later.'
            : 'Conversation disconnected. Tap Start to reconnect.';
        void stop(message);
      }
    } });
    if (myGeneration !== generation) { connected.close(); return; }
    session = connected; connecting = false;
    source = input.createMediaStreamSource(stream);
    processor = input.createScriptProcessor(4096, 1, 1);
    silent = input.createGain(); silent.gain.value = 0;
    processor.onaudioprocess = event => {
      if (!session || muted) return;
      session.sendRealtimeInput({ audio: { data: pcmToBase64(event.inputBuffer.getChannelData(0)), mimeType: `audio/pcm;rate=${input.sampleRate}` } });
    };
    source.connect(processor); processor.connect(silent); silent.connect(input.destination);
    renderState(); status('Voice connected · Just speak naturally. You can interrupt.');
    session.sendClientContent({ turns: [{ role: 'user', parts: [{ text: 'Greet me briefly and ask if I need help with my machine.' }] }], turnComplete: true });
    timer = setTimeout(() => void stop('The 10-minute demo session has ended. Start a new conversation to continue.'), 10 * 60 * 1000);
  } catch (error) {
    if (myGeneration === generation) await stop(error.name === 'NotAllowedError' ? 'Microphone permission was declined. Allow the microphone, then tap Start again.' : error.message || 'Could not start voice. Please retry.');
  }
}
function sendText(text) {
  if (!session || !text.trim()) return false;
  addTranscript(text, 'user');
  session.sendClientContent({ turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true });
  return true;
}
$('#liveStart').addEventListener('click', start);
$('#liveMute').addEventListener('click', () => {
  muted = !muted; stream?.getAudioTracks().forEach(t => { t.enabled = !muted; });
  if (muted) session?.sendRealtimeInput({ audioStreamEnd: true });
  renderState(); status(muted ? 'Microphone muted · You can still type.' : 'Microphone on · Speak naturally.');
});
$('#changeMachine').addEventListener('click', () => { if (active()) void stop('Machine changed. Start a new conversation for this machine.'); });
window.addEventListener('pagehide', () => { void stop(); });
window.CatLive = { active, start, stop, sendText };
