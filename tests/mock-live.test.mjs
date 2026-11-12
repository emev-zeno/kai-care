import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function harness({worklet=false}={}) {
  const nodes=new Map(),contexts=[],calls=[],tracks=[],intervals=new Map();let now=1000,intervalId=0;
  let callbacks,connection,closed=false;
  function element(){return {textContent:'',children:[],events:{},style:{},classList:{toggle(){}},append(n){this.children.push(n);},addEventListener(n,f){this.events[n]=f;},setAttribute(){}};}
  const document={querySelector(s){if(!nodes.has(s))nodes.set(s,element());return nodes.get(s);},createElement:element};
  document.querySelector('#model').textContent='323';
  class AC {
    constructor({sampleRate=48000}={}){this.sampleRate=sampleRate;this.state='suspended';this.currentTime=0;this.destination={};if(worklet)this.audioWorklet={addModule:async()=>{}};contexts.push(this);}
    async resume(){calls.push('resume');this.state='running';}
    async close(){this.state='closed';}
    createMediaStreamSource(){return {connect(){},disconnect(){}};}
    createScriptProcessor(){this.processor={connect(){},disconnect(){},onaudioprocess:null};return this.processor;}
    createGain(){return {gain:{},connect(){},disconnect(){}};}
    createBuffer(channels,len,rate){return {duration:len/rate,getChannelData(){return new Float32Array(len);}};}
    createBufferSource(){return {connect(){},start(){calls.push('audio');},stop(){calls.push('stopAudio');}};}
  }
  const window={AudioContext:AC,addEventListener(){},WAResources:{lookupParts:async filterType=>({filterType,fitmentConfirmed:false,parts:[{number:'360-8960',name:'Engine Fuel Filter Element'}]}),lookup:async topic=>({topic,status:'live_public_page',facts:['Public source fact']}),prepareEnquiry:args=>({prepared:true,submitted:false,summary:args.summary})}};if(worklet)window.AudioWorkletNode=class {constructor(ctx){this.port={onmessage:null};ctx.processor=this;}connect(){}disconnect(){}};
  const sdk={GoogleGenAI:class {constructor(){}live={connect:async options=>{callbacks=options.callbacks;connection={sendClientContent(v){calls.push(['text',v]);},sendRealtimeInput(v){calls.push(['input',v]);},sendToolResponse(v){calls.push(['tool',v]);},close(){closed=true;}};return connection;}};}};
  const context=vm.createContext({document,window,navigator:{mediaDevices:{getUserMedia:async constraints=>{calls.push(['microphone',constraints]);const track={enabled:true,stopped:false,stop(){this.stopped=true;}};tracks.push(track);return {getTracks:()=>[track],getAudioTracks:()=>[track]};},enumerateDevices:async()=>[{kind:'audioinput',deviceId:'default',label:'System input'},{kind:'audioinput',deviceId:'usb-mic',label:'USB microphone'}]}},fetch:async(url,options)=>{calls.push(['fetch',url,JSON.parse(options.body)]);return {ok:true,json:async()=>({token:'ephemeral-test',model:'test',apiVersion:'v1alpha',config:{}})};},AbortSignal,AbortController,atob,btoa,setTimeout,clearTimeout,Date:{now:()=>now},setInterval(fn){const id=++intervalId;intervals.set(id,fn);return id;},clearInterval(id){intervals.delete(id);},__sdk:sdk});
  const code=fs.readFileSync(new URL('../public/mock/live-voice.js',import.meta.url),'utf8').replace("import('https://esm.sh/@google/genai@1.40.0')",'Promise.resolve(__sdk)');
  vm.runInContext(code,context);
  return {window,nodes,contexts,calls,tracks,advance(ms){now+=ms;},tick(){for(const fn of [...intervals.values()])fn();},get callbacks(){return callbacks;},get closed(){return closed;}};
}

test('live voice unlocks speaker, carries product context, streams and cleans up',async()=>{
  const h=harness();await h.window.CatLive.start();
  assert(h.window.CatLive.active());
  assert.equal(h.contexts.length,1);assert.equal(h.calls[0],'resume');
  assert.equal(h.calls.find(c=>Array.isArray(c)&&c[0]==='fetch')[2].product,'323');
  h.contexts[0].processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array([-.5,0,.5])}});
  assert(h.calls.some(c=>Array.isArray(c)&&c[0]==='input'&&c[1].audio.mimeType==='audio/pcm;rate=48000'));
  h.callbacks.onmessage({serverContent:{modelTurn:{parts:[{inlineData:{data:'AAA=',mimeType:'audio/pcm;rate=24000'}}]},outputTranscription:{text:'G’day!'}}});
  assert(h.calls.includes('audio'));
  assert(h.nodes.get('#conversation').children.length>0);
  for (let turn=0;turn<3;turn++) {
    h.callbacks.onmessage({serverContent:{turnComplete:true}});
    const count=h.calls.filter(c=>Array.isArray(c)&&c[0]==='input').length;
    h.contexts[0].processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array([-.2,0,.2])}});
    assert.equal(h.calls.filter(c=>Array.isArray(c)&&c[0]==='input').length,count+1);
    assert(h.window.CatLive.active());
  }
  h.callbacks.onmessage({serverContent:{interrupted:true}});assert(h.calls.includes('stopAudio'));
  h.nodes.get('#liveMute').events.click();assert.equal(h.tracks[0].enabled,false);
  assert(h.window.CatLive.sendText('I need a fuel filter'));
  await h.window.CatLive.stop();assert(h.closed);assert(h.tracks[0].stopped);
  assert(h.contexts.every(c=>c.state==='closed'));assert(!h.window.CatLive.active());
});

test('Google billing failures are visible and release the microphone',async()=>{
  const h=harness();await h.window.CatLive.start();
  h.callbacks.onclose({reason:'Your prepayment credits are depleted.'});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.match(h.nodes.get('#liveStatus').textContent,/credits are depleted/);
  assert(h.tracks[0].stopped);assert(!h.window.CatLive.active());
});

test('a dropped connection reconnects with context and keeps microphone capture alive',async()=>{
  const h=harness();await h.window.CatLive.start();
  h.callbacks.onmessage({serverContent:{inputTranscription:{text:'I need a fuel filter'},outputTranscription:{text:'What is the serial number?'},turnComplete:true}});
  h.callbacks.onclose({code:1011,reason:'Internal server error'});
  assert.match(h.nodes.get('#liveStatus').textContent,/Reconnecting/);
  await new Promise(resolve=>setTimeout(resolve,800));
  assert.equal(h.calls.filter(c=>Array.isArray(c)&&c[0]==='fetch').length,2);
  assert.equal(h.contexts.length,1);assert(!h.tracks[0].stopped);assert(h.window.CatLive.active());
  const restored=h.calls.filter(c=>Array.isArray(c)&&c[0]==='text').at(-1)[1];
  assert.match(JSON.stringify(restored),/fuel filter/);assert.match(JSON.stringify(restored),/serial number/);
  h.contexts[0].processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array([.1,.2])}});
  assert(h.calls.some(c=>Array.isArray(c)&&c[0]==='input'));
  await h.window.CatLive.stop();
});

test('ending a conversation cancels pending reconnection',async()=>{
  const h=harness();await h.window.CatLive.start();
  h.callbacks.onclose({code:1011,reason:'Internal server error'});
  await h.window.CatLive.stop();
  await new Promise(resolve=>setTimeout(resolve,800));
  assert.equal(h.calls.filter(c=>Array.isArray(c)&&c[0]==='fetch').length,1);
  assert(!h.window.CatLive.active());
});

test('both sides of the spoken conversation have their own labelled transcript',async()=>{
  const h=harness();await h.window.CatLive.start();
  h.callbacks.onmessage({serverContent:{inputTranscription:{text:'I need a fuel '}}});
  h.callbacks.onmessage({serverContent:{inputTranscription:{text:'filter'},outputTranscription:{text:'What is your serial number?'}}});
  const bubbles=h.nodes.get('#conversation').children;
  assert.equal(bubbles[0].children[0].textContent,'YOU · LIVE');
  assert.equal(bubbles[0].children[1].textContent,'I need a fuel filter');
  assert.equal(bubbles[1].children[0].textContent,'MACHINE MATE · LIVE');
  assert.equal(bubbles[1].children[1].textContent,'What is your serial number?');
  await h.window.CatLive.stop();
});

test('a stalled worklet switches to fallback capture without ending the call',async()=>{
  const h=harness({worklet:true});await h.window.CatLive.start();
  assert(h.contexts[0].processor.port);
  h.advance(4000);h.tick();
  assert.equal(typeof h.contexts[0].processor.onaudioprocess,'function');
  h.contexts[0].processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array([.1,.1])}});
  assert(h.calls.some(c=>Array.isArray(c)&&c[0]==='input'&&c[1].audio));
  assert(h.window.CatLive.active());await h.window.CatLive.stop();
});

test('speech followed by silence flushes a spoken turn automatically',async()=>{
  const h=harness();await h.window.CatLive.start();
  const speak=()=>h.contexts[0].processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(4800).fill(.1)}});
  speak();h.advance(100);speak();h.advance(1100);
  h.contexts[0].processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(4800)}});
  assert(h.calls.some(c=>Array.isArray(c)&&c[0]==='input'&&c[1].audioStreamEnd));
  assert.match(h.nodes.get('#liveStatus').textContent,/spoken question has been sent/);
  assert(h.window.CatLive.active());await h.window.CatLive.stop();
});

test('silence is reported as missing sound rather than a working microphone',async()=>{
  const h=harness();await h.window.CatLive.start();
  h.advance(8000);
  h.contexts[0].processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(4800)}});
  h.tick();assert.match(h.nodes.get('#micState').textContent,/No microphone sound/);
  await h.window.CatLive.stop();
});

test('Google resource tool calls receive source data and enquiry drafts stay unsubmitted',async()=>{
  const h=harness();await h.window.CatLive.start();
  h.callbacks.onmessage({toolCall:{functionCalls:[{id:'resource-1',name:'lookup_william_adams',args:{topic:'sos'}}]}});
  await new Promise(resolve=>setTimeout(resolve,0));
  const lookup=h.calls.filter(c=>Array.isArray(c)&&c[0]==='tool').at(-1)[1].functionResponses[0];
  assert.equal(lookup.id,'resource-1');assert.equal(lookup.response.result.topic,'sos');assert.equal(lookup.response.result.status,'live_public_page');
  h.callbacks.onmessage({toolCall:{functionCalls:[{id:'parts-1',name:'lookup_filter_parts',args:{filterType:'fuel'}}]}});
  await new Promise(resolve=>setTimeout(resolve,0));
  const parts=h.calls.filter(c=>Array.isArray(c)&&c[0]==='tool').at(-1)[1].functionResponses[0];
  assert.equal(parts.response.result.parts[0].number,'360-8960');assert.match(parts.response.result.parts[0].name,/Fuel Filter/);assert.equal(parts.response.result.fitmentConfirmed,false);
  h.callbacks.onmessage({toolCall:{functionCalls:[{id:'draft-1',name:'prepare_service_enquiry',args:{summary:'Loss of power'}}]}});
  await new Promise(resolve=>setTimeout(resolve,0));
  const draft=h.calls.filter(c=>Array.isArray(c)&&c[0]==='tool').at(-1)[1].functionResponses[0];
  assert.equal(draft.response.result.submitted,false);await h.window.CatLive.stop();
});

test('interrupted source lookups are cancelled without sending stale tool results',async()=>{
  const h=harness();await h.window.CatLive.start();let aborted=false;
  h.window.WAResources.lookup=(topic,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(new Error('cancelled'));}));
  h.callbacks.onmessage({toolCall:{functionCalls:[{id:'cancel-1',name:'lookup_william_adams',args:{topic:'service'}}]}});
  h.callbacks.onmessage({toolCallCancellation:{ids:['cancel-1']}});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert(aborted);assert(!h.calls.some(c=>Array.isArray(c)&&c[0]==='tool'));await h.window.CatLive.stop();
});
