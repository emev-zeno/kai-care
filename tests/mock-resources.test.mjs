import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractPublicText, lookupResource, isResourceTopic} from '../lib/wa-resources.ts';
import {createResourceHandler} from '../api/mock-resources.ts';

function response() {return {code:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(body){this.body=body;return this;}};}
test('public lookup uses a fixed source, extracts the main page and returns source-backed facts',async()=>{
  let requested;
  const html='<nav>Ignore this navigation</nav><main><style>hidden</style><h1>MAKE SEARCHING AND FINDING YOUR PARTS SIMPLE</h1><p>Find parts by serial number. Check pricing and availability. View order history.</p><script>bad()</script></main>';
  const result=await lookupResource('filters',async(url)=>{requested=url;return new Response(html,{headers:{'content-type':'text/html'}});});
  assert.equal(requested,'https://www.williamadams.com.au/pages/parts/');
  assert.equal(result.status,'live_public_page');assert(result.checkedAt);assert.equal(result.facts.length,3);
  assert.match(result.actionUrl,/parts.cat.com\/en\/williamadams/);assert(result.excerpt.split(' ').length<=25);
  assert.doesNotMatch(extractPublicText(html),/navigation|hidden|bad/);
  assert.match(result.limitations,/No part number, stock or price/);
});
test('unavailable pages return an explicitly dated reviewed reference',async()=>{
  const result=await lookupResource('sos',async()=>{throw new Error('network unavailable');});
  assert.equal(result.status,'reviewed_reference');assert.equal(result.checkedAt,null);
  assert.match(result.notice,/could not be refreshed/);assert(result.referenceReviewedAt);
});
test('redirects to unrelated hosts are not followed',async()=>{
  let calls=0;
  const result=await lookupResource('visionlink',async()=>{calls++;return new Response('',{status:302,headers:{location:'http://127.0.0.1/private'}});});
  assert.equal(calls,1);assert.equal(result.status,'reviewed_reference');
});
test('the public API accepts only known topics and read-only requests',async()=>{
  let requests=0;const handler=createResourceHandler(async()=>{requests++;throw new Error('unexpected fetch');});
  for(const topic of ['__proto__','https://other.example','unknown']){const res=response();await handler({method:'GET',query:{topic}},res);assert.equal(res.code,400);}
  const post=response();await handler({method:'POST',query:{topic:'service'}},post);assert.equal(post.code,405);
  assert.equal(requests,0);assert(!isResourceTopic('__proto__'));
});
