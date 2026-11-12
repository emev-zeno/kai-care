import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source={topic:'filters',title:'William Adams parts and filters',sourceUrl:'https://www.williamadams.com.au/pages/parts/',actionUrl:'https://parts.cat.com/en/williamadams/category/filters-and-fluids-filters',actionLabel:'Browse filters',status:'live_public_page',checkedAt:'2026-11-12T00:00:00Z',referenceReviewedAt:'2026-11-12',facts:['Look up parts by serial number.'],limitations:'No fitment or stock is confirmed.'};
function harness(data=source){
  const nodes=new Map(),requests=[],clipboard=[];
  class Element {
    constructor(){this.children=[];this.events={};this._text='';this.className='';}
    set textContent(value){this._text=value;this.children=[];} get textContent(){return this._text+this.children.map(c=>c.textContent||'').join(' ');}
    append(...items){this.children.push(...items);} addEventListener(name,fn){this.events[name]=fn;}setAttribute(){}focus(){}select(){}
  }
  const document={querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);},querySelectorAll(s){return s==='#conversation .bubble.user'?document.querySelector('#conversation').children.filter(n=>n.className==='bubble user'):[];},createElement:()=>new Element()};
  document.querySelector('#model').textContent='323';
  document.querySelector('#conversation');
  const window={};
  vm.runInNewContext(fs.readFileSync(new URL('../public/mock/resources.js',import.meta.url),'utf8'),{window,document,URL,URLSearchParams,Date,AbortSignal,navigator:{clipboard:{writeText:async text=>clipboard.push(text)}},fetch:async url=>{requests.push(url);return {ok:true,json:async()=>data};}});
  return {window,document,nodes,requests,clipboard,Element};
}
test('resource lookup renders official source and action links with retrieval status',async()=>{
  const h=harness();await h.window.WAResources.lookup('filters');
  assert.equal(h.requests[0],'/api/mock-resources?topic=filters');
  const card=h.nodes.get('#conversation').children[0];assert.match(card.textContent,/PUBLIC SOURCE/);
  assert(card.children.some(n=>n.href===source.sourceUrl));assert(card.children.some(n=>n.href===source.actionUrl));
  assert.match(h.nodes.get('#resourceStatus').textContent,/retrieved/);
  assert.equal(h.window.WAResources.allowedUrl('https://other.example/phish'),null);
});
test('resource cards reject off-domain action links',async()=>{
  const h=harness({...source,actionUrl:'https://other.example'});
  await assert.rejects(h.window.WAResources.lookup('filters'),/not approved/);
  assert.equal(h.nodes.get('#conversation').children.length,0);
});
test('service drafts stay local, use the selected machine and retain only user-provided identifiers',async()=>{
  const h=harness();const user=new h.Element();user.className='bubble user';user.textContent='My serial number is ABC12345';h.nodes.get('#conversation').append(user);
  const result=h.window.WAResources.prepareEnquiry({summary:'Loses power under load',serialNumber:'ABC12345',warningCode:'INVENTED'});
  assert.equal(result.submitted,false);assert.equal(result.model,'323');assert.equal(result.serialNumber,'ABC12345');assert.equal(result.warningCode,'Not supplied');
  const draft=h.nodes.get('#conversation').children.at(-1);assert.match(draft.textContent,/DRAFT ONLY/);
  assert.equal(h.requests.length,0);const copy=draft.children.find(n=>n.textContent==='Copy enquiry');await copy.events.click();assert.match(h.clipboard[0],/Cat 323/);
  assert.match(h.clipboard[0],/not been submitted/);
});

test('filter references show the actual name and number, with William Adams ordering links',async()=>{
  const h=harness({product:'323',referencePrefix:'YBL',isDemoVariant:true,fitmentConfirmed:false,
    guideUrl:'https://www.cat.com/en_AU/support/caterpillar-service-center/cat-320-320GC-323-maintenance-and-service.html',
    parts:[{name:'Engine Fuel Filter Element',number:'360-8960',purpose:'Fuel filtration',sourceUrl:'https://parts.cat.com/en/catcorp/product/360-8960',storeUrl:'https://parts.cat.com/en/williamadams/product/360-8960'}],limitations:'Confirm serial fit.',notice:'Reviewed manufacturer reference.'});
  await h.window.WAResources.lookupParts('fuel',{serialPrefix:'YBL'});
  assert.match(h.requests[0],/product=323/);assert(!h.requests[0].includes('prefix='));
  const card=h.nodes.get('#conversation').children[0];assert.match(card.textContent,/Engine Fuel Filter Element/);assert.match(card.textContent,/360-8960/);assert.match(card.textContent,/FITMENT NOT CONFIRMED/);
});
