import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

for (const rate of [44100, 48000]) test(`microphone stays active and resamples ${rate} Hz to 16 kHz`, () => {
  let Processor; const chunks=[];
  class Base { constructor(){this.port={postMessage(data){chunks.push(data.slice());}};} }
  const context=vm.createContext({AudioWorkletProcessor:Base,sampleRate:rate,Float32Array,registerProcessor(name,klass){Processor=klass;}});
  vm.runInContext(fs.readFileSync(new URL('../public/mock/microphone-worklet.js',import.meta.url),'utf8'),context);
  const processor=new Processor();
  for(let second=0;second<3;second++) {
    for(let offset=0;offset<rate;offset+=128) {
      const audio=new Float32Array(Math.min(128,rate-offset)).fill(.25);
      const output=new Float32Array(128).fill(1);
      assert.equal(processor.process([[audio]],[[output]]),true);
      assert(output.every(n=>n===0));
    }
    assert.equal(chunks.length,(second+1)*10);
  }
  assert(chunks.every(chunk=>chunk.length===1600&&chunk.every(n=>n===.25)));
});
