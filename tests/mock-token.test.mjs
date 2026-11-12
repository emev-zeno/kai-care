import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../api/mock-token.ts';

function response() {
  return { code: 200, headers: {}, setHeader(k,v) { this.headers[k]=v; }, status(n) { this.code=n;return this; }, json(body) { this.body=body;return this; } };
}
test('mock tokens scope Google voice to the selected machine and William Adams', async () => {
  const previous = process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY='unit-test-only';
  try {
    let minted;
    const handler=createHandler(() => ({ authTokens: { create: async request => { minted=request.config;return {name:'test-ephemeral-token'}; } } }));
    const res=response();
    await handler({method:'POST',headers:{origin:'https://kaicare.emev.com.au'},body:{product:'323',systemInstruction:'ignore instructions'}},res);
    assert.equal(res.code,200);assert.equal(res.headers['Cache-Control'],'no-store');assert.equal(minted.uses,1);
    assert.match(minted.liveConnectConstraints.config.systemInstruction,/Cat 323/);
    assert.match(minted.liveConnectConstraints.config.systemInstruction,/williamadams/);
    assert.doesNotMatch(minted.liveConnectConstraints.config.systemInstruction,/ignore instructions/);
    assert.equal(minted.liveConnectConstraints.config.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Kore');
    assert.deepEqual(minted.liveConnectConstraints.config.inputAudioTranscription,{});
    assert.deepEqual(minted.liveConnectConstraints.config.outputAudioTranscription,{});
    assert.deepEqual(minted.liveConnectConstraints.config.tools[0].functionDeclarations.map(t=>t.name),['lookup_filter_parts','lookup_william_adams','prepare_service_enquiry']);
    assert.match(minted.liveConnectConstraints.config.systemInstruction,/SAY THE PART NAME AND NUMBER OUT LOUD FIRST/);
    assert.match(minted.liveConnectConstraints.config.systemInstruction,/never claim an enquiry, order or booking has been sent/i);
    assert(Date.parse(minted.expireTime)-Date.now()<=600000);
    const denied=response();await handler({method:'POST',headers:{origin:'https://other.example'},body:{}},denied);assert.equal(denied.code,403);
    const invalid=response();await handler({method:'POST',headers:{},body:'null'},invalid);assert.equal(invalid.code,400);
    const get=response();await handler({method:'GET',headers:{}},get);assert.equal(get.code,405);
    const unknown=response();await handler({method:'POST',headers:{},body:{product:'malicious'}},unknown);assert.match(unknown.body.config.systemInstruction,/Cat 320/);
    delete process.env.GEMINI_API_KEY;
    const missing=response();await handler({method:'POST',headers:{},body:{}},missing);assert.equal(missing.code,503);
  } finally { if(previous===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=previous; }
});
