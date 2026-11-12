import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookupFilterParts, extractPartName, GUIDE_URL} from '../lib/filter-parts.js';
import {createPartsHandler} from '../api/mock-parts.ts';

function response(){return {code:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(body){this.body=body;return this;}};}
const guide='<main>ZBN YBL RAZ 322-3155 360-8960 421-9625 479-8989 479-8991 491-5241</main>';
const fetcher=async url=>new Response(url===GUIDE_URL?guide:`<h1>${url.split('/').at(-1)}: Retrieved manufacturer filter name</h1>`);
test('filter lookup returns named parts and preserves reference-only status',async()=>{
  const result=await lookupFilterParts('320','fuel',undefined,fetcher);
  assert.equal(result.referencePrefix,'ZBN');assert.equal(result.isDemoVariant,true);assert.equal(result.fitmentConfirmed,false);
  assert.deepEqual(result.parts.map(p=>p.number),['360-8960','421-9625']);
  assert(result.parts.every(p=>p.name==='Retrieved manufacturer filter name'));
  assert.equal(result.status,'public_reference_checked');assert.equal(result.price,null);assert.equal(result.availability,null);
  assert(result.parts.every(p=>p.storeUrl.startsWith('https://parts.cat.com/en/williamadams/')));
});
test('unknown prefixes never borrow the demo variant’s parts',async()=>{
  let calls=0;const result=await lookupFilterParts('323','air','ABC',async()=>{calls++;throw Error();});
  assert.equal(result.status,'variant_not_covered');assert.equal(result.parts.length,0);assert.equal(calls,0);
});
test('RAZ references omit the inline screen not listed for that variant',async()=>{
  const result=await lookupFilterParts('323','fuel','RAZ',fetcher);
  assert.deepEqual(result.parts.map(p=>p.number),['360-8960']);assert.equal(result.isDemoVariant,false);
});
test('offline references still provide reviewed names and numbers without asserting a live lookup',async()=>{
  const result=await lookupFilterParts('323','engine_oil',undefined,async()=>{throw Error('unavailable');});
  assert.equal(result.status,'reviewed_reference');assert.equal(result.guideCheckedAt,null);
  assert.equal(result.parts[0].number,'322-3155');assert.match(result.parts[0].name,/Lube Filter/);
  assert.equal(result.parts[0].nameSource,'reviewed_manufacturer_reference');
});
test('part identity extraction requires the exact part number in the heading',()=>{
  assert.equal(extractPartName('<h1>479-8989: Primary Engine Air Filter</h1>','479-8989'),'Primary Engine Air Filter');
  assert.equal(extractPartName('<h1>CAT shop</h1>','479-8989'),null);
});
test('parts endpoint rejects unsupported categories and full serial numbers',async()=>{
  const handler=createPartsHandler(fetcher);
  for(const query of [{product:'320',filter:'unknown'},{product:'D6',filter:'fuel'},{product:'320',filter:'air',prefix:'ZBN123456'}]){
    const res=response();await handler({method:'GET',query},res);assert.equal(res.code,400);
  }
});
