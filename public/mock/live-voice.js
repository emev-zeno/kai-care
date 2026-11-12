// Same Gemini Live audio approach and Kore voice as KaiCare.
let session = null, input = null, output = null, stream = null, source = null;
let processor = null, silent = null, timer = null, connecting = false, muted = false;
let generation = 0, nextAudioTime = 0, userText = '', modelText = '';
let userBubble = null, modelBubble = null;
let turnFinished = true;
let connectionId = 0, reconnectCount = 0, reconnecting = false, errorTimer = null;
let conversationHistory = [];
let micWatchdog = null, lastPacketAt = 0, lastSoundAt = 0, captureStartedAt = 0;
let workletLoaded = false, captureFallback = false, lastVoiceAt = 0, voicedMs = 0;
let switchingMic = false;
const playing = new Set();
const $ = s => document.querySelector(s);
const status = text => { $('#liveStatus').textContent = text; };
const active = () => !!session || connecting;

function addTranscript(text, role) {
  const box = document.createElement('div');
  box.className = 'bubble' + (role === 'user' ? ' user' : '');
  const label = document.createElement('small');
  label.textContent = role === 'user' ? 'YOU · LIVE' : 'MACHINE MATE · LIVE';
  box.append(label);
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
function listening() {
  if (session && !muted && !playing.size && turnFinished) status('Listening · Tell me more, or ask your next question.');
}
function updateAudioState() {
  const paused = !!session && output?.state !== 'running';
  $('#resumeAudio').hidden = !paused;
  if (paused) status('Audio paused by your browser. Tap Resume audio to continue.');
}
function capture(samples, rate) {
  if (!session || muted) return;
  lastPacketAt = Date.now();
  let power = 0; for (const sample of samples) power += sample * sample;
  const rms = Math.sqrt(power / Math.max(1, samples.length));
  const level = Math.min(100, rms * 450);
  $('#micLevel').style.width = level + '%';
  if (rms > .007) { lastSoundAt = lastVoiceAt = Date.now(); voicedMs += samples.length / rate * 1000; }
  $('#micState').textContent = level > 3 ? 'Microphone is hearing you'
    : Date.now() - Math.max(captureStartedAt, lastSoundAt) > 7000 ? 'No microphone sound detected · Check the selected input'
    : 'Microphone on · Speak to move the meter';
  try {
    session.sendRealtimeInput({ audio: { data: pcmToBase64(samples), mimeType: `audio/pcm;rate=${rate}` } });
    // Flush a completed spoken question as well as relying on Google's VAD.
    // Sending the next audio packet automatically reopens the audio stream.
    if (voicedMs >= 200 && Date.now() - lastVoiceAt > 900) finishSpeaking(false);
  }
  catch { void reconnect(generation); }
}
function finishSpeaking(manual = true) {
  if (!session || muted) return;
  if (manual && (!lastSoundAt || Date.now() - lastSoundAt > 15000)) {
    status('No microphone sound detected. Choose the correct input below, then speak again.'); return;
  }
  try { session.sendRealtimeInput({ audioStreamEnd: true }); voicedMs = 0; }
  catch { void reconnect(generation); return; }
  if (!playing.size) status('Thinking · Your spoken question has been sent.');
}
function microphoneConstraints() {
  const deviceId = $('#micDevice').value;
  return { audio: { ...(deviceId ? { deviceId: { exact: deviceId } } : {}), echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false };
}
async function listMicrophones() {
  if (!navigator.mediaDevices?.enumerateDevices) return;
  try {
    const select = $('#micDevice'), selected = select.value;
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === 'audioinput');
    select.replaceChildren();
    const defaultOption = document.createElement('option'); defaultOption.value = ''; defaultOption.textContent = 'System default microphone'; select.append(defaultOption);
    for (const [index, device] of devices.entries()) {
      const option = document.createElement('option'); option.value = device.deviceId;
      option.textContent = device.label || `Microphone ${index + 1}`; select.append(option);
    }
    if (devices.some(device => device.deviceId === selected)) select.value = selected;
  } catch { /* Device labels are optional; default capture still works. */ }
}
function disconnectCapture() {
  clearInterval(micWatchdog); micWatchdog = null;
  if (processor) { if (processor.port) processor.port.onmessage = null; processor.onaudioprocess = null; processor.disconnect(); processor = null; }
  source?.disconnect(); source = null; silent?.disconnect(); silent = null;
}
async function attachCapture(myGeneration, fallback = false) {
  disconnectCapture();
  if (!stream || !input || myGeneration !== generation) return;
  captureFallback = fallback; captureStartedAt = lastPacketAt = Date.now(); lastSoundAt = 0; voicedMs = 0;
  source = input.createMediaStreamSource(stream);
  if (!fallback && input.audioWorklet && window.AudioWorkletNode) {
    try {
      if (!workletLoaded) { await input.audioWorklet.addModule('/mock/microphone-worklet.js?v=6'); workletLoaded = true; }
      if (myGeneration !== generation) return;
      processor = new window.AudioWorkletNode(input, 'cat-microphone');
      processor.port.onmessage = event => capture(event.data, 16000);
      processor.onprocessorerror = () => { if (myGeneration === generation) void attachCapture(myGeneration, true); };
    } catch { processor = null; }
  }
  if (!processor) {
    captureFallback = true;
    processor = input.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = event => { event.outputBuffer?.getChannelData(0).fill(0); capture(event.inputBuffer.getChannelData(0), input.sampleRate); };
  }
  silent = input.createGain(); silent.gain.value = 1;
  source.connect(processor); processor.connect(silent); silent.connect(input.destination);
  micWatchdog = setInterval(() => {
    if (!session || muted || switchingMic) return;
    if (input?.state !== 'running') { updateAudioState(); return; }
    if (Date.now() - lastPacketAt > 3000) {
      if (!captureFallback) { status('Restarting microphone capture…'); void attachCapture(myGeneration, true); }
      else { $('#micState').textContent = 'Microphone capture stalled'; status('Microphone capture stopped. Click Reconnect microphone, or select a different input.'); }
    } else if (Date.now() - Math.max(captureStartedAt, lastSoundAt) > 7000) {
      $('#micState').textContent = 'No microphone sound detected · Check the selected input';
    }
  }, 1000);
}
async function switchMicrophone() {
  if (!session) { status('Select your microphone, then tap Start voice conversation.'); return; }
  if (switchingMic) return;
  switchingMic = true; const myGeneration = generation;
  status('Reconnecting microphone…'); disconnectCapture();
  stream?.getTracks().forEach(track => { track.onended = null; track.stop(); }); stream = null;
  try {
    await input.resume();
    const mic = await navigator.mediaDevices.getUserMedia(microphoneConstraints());
    if (myGeneration !== generation) { mic.getTracks().forEach(track => track.stop()); return; }
    stream = mic; for (const track of stream.getAudioTracks()) track.enabled = !muted;
    await attachCapture(myGeneration); await listMicrophones(); listening();
  } catch { status('Could not open that microphone. Select another input and click Reconnect microphone.'); }
  finally { switchingMic = false; }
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
  turnFinished = false; status('Speaking · You can interrupt or ask another question when I finish.');
  playing.add(node); node.onended = () => { playing.delete(node); listening(); };
  nextAudioTime = Math.max(nextAudioTime, output.currentTime);
  node.start(nextAudioTime); nextAudioTime += buffer.duration;
}
function rememberTurn() {
  if (userText.trim()) conversationHistory.push({role: 'user', parts: [{text: userText.trim()}]});
  if (modelText.trim()) conversationHistory.push({role: 'model', parts: [{text: modelText.trim()}]});
  conversationHistory = conversationHistory.slice(-20);
  userText = ''; modelText = ''; userBubble = null; modelBubble = null;
}
function receive(message) {
  const content = message.serverContent;
  if (!content) return;
  if (content.interrupted) { stopAudio(); turnFinished = true; rememberTurn(); listening(); }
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
  if (content.turnComplete) { reconnectCount = 0; turnFinished = true; rememberTurn(); listening(); }
}
async function openSession(myGeneration) {
  const currentConnection = ++connectionId;
  const [sdk, response] = await Promise.all([
    import('https://esm.sh/@google/genai@1.40.0'),
    fetch('/api/mock-token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: $('#model').textContent.trim() }), signal: AbortSignal.timeout(20000) })
  ]);
  if (myGeneration !== generation || currentConnection !== connectionId) return null;
  if (!response.ok) { let error; try { error = (await response.json()).error; } catch {} throw new Error(error || 'Voice could not start. Please retry shortly.'); }
  const info = await response.json();
  const ai = new sdk.GoogleGenAI({ apiKey: info.token, httpOptions: { apiVersion: info.apiVersion } });
  const connected = await ai.live.connect({ model: info.model, config: info.config, callbacks: {
    onmessage: message => { if (myGeneration === generation && currentConnection === connectionId) receive(message); },
    onerror: () => { if (myGeneration === generation && currentConnection === connectionId) { clearTimeout(errorTimer); errorTimer = setTimeout(() => void reconnect(myGeneration), 500); } },
    onclose: event => {
      if (myGeneration !== generation || currentConnection !== connectionId) return null;
      const reason = String(event?.reason || '');
      const message = /prepayment|credits.*depleted|billing/i.test(reason)
        ? 'Google voice credits are depleted. The demo owner needs to top up the Google AI Studio project, then try again.'
        : /quota|resource.exhausted|rate.limit/i.test(reason)
          ? 'Google voice has reached its usage limit. Please try again later.'
          : 'Conversation disconnected. Tap Start to reconnect.';
      if (/prepayment|credits.*depleted|billing|quota|resource.exhausted|rate.limit/i.test(reason) || event?.code === 1008) void stop(message);
      else void reconnect(myGeneration);
    }
  } });
  if (myGeneration !== generation || currentConnection !== connectionId) { connected.close(); return null; }
  return connected;
}
async function reconnect(myGeneration) {
  if (myGeneration !== generation || reconnecting) return;
  if (++reconnectCount > 2) { await stop('The voice service is having trouble reconnecting. Tap Start to try again.'); return; }
  reconnecting = true; connecting = true; clearTimeout(errorTimer); connectionId++;
  const oldSession = session; session = null;
  try { oldSession?.close(); } catch {}
  stopAudio(); turnFinished = true; rememberTurn(); renderState();
  status('Reconnecting voice… Your conversation is kept.');
  try {
    await new Promise(resolve => setTimeout(resolve, 700));
    if (myGeneration !== generation) return;
    const connected = await openSession(myGeneration);
    if (!connected || myGeneration !== generation) return;
    session = connected; connecting = false; reconnecting = false;
    renderState(); updateAudioState(); listening();
    if (conversationHistory.length) {
      const turns = conversationHistory.slice(-20);
      if (turns[0].role === 'model') turns.unshift({role: 'user', parts: [{text: 'Continue our machine support conversation using the following context.'}]});
      session.sendClientContent({turns, turnComplete: turns.at(-1).role === 'user'});
    } else {
      session.sendClientContent({turns: [{role: 'user', parts: [{text: 'Greet me briefly and ask if I need help with my machine.'}]}], turnComplete: true});
    }
  } catch {
    if (myGeneration === generation) { reconnecting = false; await reconnect(myGeneration); }
  }
}
async function stop(message = 'Conversation ended. Tap Start to talk again.') {
  generation++; connectionId++; reconnecting = false; connecting = false; clearTimeout(timer); clearTimeout(errorTimer);
  const oldSession = session; session = null;
  disconnectCapture();
  stream?.getTracks().forEach(track => track.stop()); stream = null;
  try { oldSession?.close(); } catch {}
  stopAudio();
  const oldInput = input, oldOutput = output; input = null; output = null;
  await Promise.allSettled([...new Set([oldInput, oldOutput])].filter(Boolean).map(context => context.close()));
  turnFinished = true; $('#resumeAudio').hidden = true; $('#micLevel').style.width = '0%'; $('#micState').textContent = 'Microphone off';
  muted = false; renderState(); status(message);
}
async function start() {
  if (active()) { await stop(); return; }
  $('.assistant-panel')?.scrollIntoView?.({block: 'start', behavior: 'smooth'});
  const myGeneration = ++generation;
  conversationHistory = []; userText = ''; modelText = ''; userBubble = null; modelBubble = null;
  reconnectCount = 0; turnFinished = true; connecting = true;
  renderState(); status('Connecting to Google voice…');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access needs a secure browser. Open this page directly in Safari, Chrome or Edge.');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Live audio is unavailable in this browser.');
    // Unlock the output during the actual button tap, before network or permission awaits.
    // Share one hardware-rate context: separate input/output contexts can interrupt
    // each other on mobile devices when the assistant starts playing audio.
    output = new AC(); input = output; workletLoaded = false;
    output.onstatechange = updateAudioState;
    await output.resume();
    const mic = await navigator.mediaDevices.getUserMedia(microphoneConstraints());
    if (myGeneration !== generation) { mic.getTracks().forEach(t => t.stop()); return; }
    stream = mic;
    await listMicrophones();
    for (const track of stream.getAudioTracks()) track.onended = () => { if (myGeneration === generation) void stop('Microphone disconnected. Tap Start to reconnect.'); };
    const connected = await openSession(myGeneration);
    if (!connected || myGeneration !== generation) return;
    session = connected; connecting = false;
    await attachCapture(myGeneration);
    renderState(); updateAudioState(); status('Listening · Speak naturally. The microphone stays on between replies.');
    conversationHistory.push({role: 'user', parts: [{text: 'Greet me briefly and ask if I need help with my machine.'}]});
    session.sendClientContent({ turns: [{ role: 'user', parts: [{ text: 'Greet me briefly and ask if I need help with my machine.' }] }], turnComplete: true });
    timer = setTimeout(() => void stop('The 10-minute demo session has ended. Start a new conversation to continue.'), 10 * 60 * 1000);
  } catch (error) {
    if (myGeneration === generation) await stop(error.name === 'NotAllowedError' ? 'Microphone permission was declined. Allow the microphone, then tap Start again.' : error.message || 'Could not start voice. Please retry.');
  }
}
function sendText(text) {
  if (!session || !text.trim()) return false;
  addTranscript(text, 'user');
  conversationHistory.push({role: 'user', parts: [{text}]});
  session.sendClientContent({ turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true });
  return true;
}
$('#liveStart').addEventListener('click', start);
$('#liveMute').addEventListener('click', () => {
  muted = !muted; stream?.getAudioTracks().forEach(t => { t.enabled = !muted; });
  if (muted) session?.sendRealtimeInput({ audioStreamEnd: true });
  $('#micState').textContent = muted ? 'Microphone muted' : 'Microphone on · Ready for your next question';
  if (muted) $('#micLevel').style.width = '0%';
  renderState(); status(muted ? 'Microphone muted · You can still type.' : 'Listening · Speak naturally.');
});
$('#resumeAudio').addEventListener('click', async () => { try { await output?.resume(); updateAudioState(); listening(); } catch { status('Audio could not resume. End the conversation, then start again.'); } });
$('#micDevice').addEventListener('change', switchMicrophone);
$('#restartMic').addEventListener('click', switchMicrophone);
$('#finishSpeaking').addEventListener('click', () => finishSpeaking(true));
$('#changeMachine').addEventListener('click', () => { if (active()) void stop('Machine changed. Start a new conversation for this machine.'); });
window.addEventListener('pagehide', () => { void stop(); });
window.CatLive = { active, start, stop, sendText };
