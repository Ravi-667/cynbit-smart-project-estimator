import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate,RequestError} from '../pricing/estimate.ts';
import {catalogVersion,packages,addons,carePlans} from '../pricing/catalog.ts';

const example = {catalogVersion,packageId:'business',addonIds:['landing'],extraPages:0,care:'growth'};
const offer = (changes={}) => estimate({...example,...changes},'offer');

test('Business plus a landing page separates the monthly plan',()=>{
  const q=offer();
  assert.deepEqual(q.pricedWork,{kind:'fixed',minPaise:1299800,maxPaise:1299800});
  assert.equal(q.monthlyPaise,99900);
  assert.deepEqual(q.illustrativeMilestonesPaise,{confirmation:649900,design:389940,handover:259960});
  assert.match(q.notice,/conditional/);
});
test('Regular pricing is the default and does not reuse the offer',()=>{
  assert.equal(estimate(example).pricedWork.minPaise,2099800);
});
test('Two extra pages add both range endpoints',()=>{
  const q=offer({extraPages:2});
  assert.deepEqual(q.pricedWork,{kind:'range',minPaise:1449800,maxPaise:1599800});
  assert.equal(q.illustrativeMilestonesPaise,null);
});
test('Custom website and migration are open ended',()=>{
  const q=offer({packageId:'custom',addonIds:['migrate']});
  assert.deepEqual(q.pricedWork,{kind:'from',minPaise:3699900,maxPaise:null});
  assert.equal(q.illustrativeMilestonesPaise,null);
});
test('Quote-only work stays visible and has no invented value',()=>{
  const q=offer({addonIds:['landing','api']});
  assert.equal(q.pricedWork.minPaise,1299800);
  assert.equal(q.lines.at(-1).minPaise,null);
  assert.equal(q.pending.length,1);
  assert.equal(q.illustrativeMilestonesPaise,null);
});
test('Switching to e-commerce flags a possible gateway overlap',()=>{
  assert.equal(offer({addonIds:['gateway']}).pricedWork.minPaise,1249800);
  const q=offer({packageId:'ecommerce',addonIds:['gateway']});
  assert.equal(q.pricedWork.minPaise,2499900);
  assert.equal(q.lines.at(-1).kind,'review');
  assert.equal(q.illustrativeMilestonesPaise,null);
});
test('Business Pro plus CMS requires clarification',()=>{
  const q=offer({packageId:'pro',addonIds:['cms']});
  assert.equal(q.pending.length,1);
  assert.equal(q.pricedWork.minPaise,1999900);
});
test('Mixed ranges, starting rates and pending rows retain their distinct meanings',()=>{
  const q=offer({extraPages:2,addonIds:['api','cms']});
  assert.deepEqual(q.pricedWork,{kind:'from',minPaise:1449800,maxPaise:null});
  assert.equal(q.pending.length,1);
  assert.equal(q.illustrativeMilestonesPaise,null);
});
test('Automation remains distinct from basic WhatsApp integration',()=>{
  assert.equal(offer({packageId:'launch',addonIds:['whatsapp']}).pricedWork.minPaise,799800);
});
test('Reject missing fields, unknown IDs, duplicates, invalid quantities and client prices',()=>{
  for(const bad of [null,{},'abc',[],{...example,packageId:'invalid'},{...example,care:'wrong'},
    {...example,addonIds:['unknown']},{...example,addonIds:['cms','cms']},{...example,addonIds:['constructor']},
    {...example,extraPages:51},{...example,extraPages:1.5},{...example,extraPages:-1},{...example,extraPages:'2'},
    {...example,total:1},{...example,scenario:'offer'}]) {
    assert.throws(()=>estimate(bad),e=>e instanceof RequestError && e.status===422);
  }
});
test('An old catalog forces a fresh review',()=>{
  assert.throws(()=>offer({catalogVersion:'v0'}),e=>e instanceof RequestError && e.status===409);
});
test('All 10,240 sampled configurations keep monthly care out of the base and reconcile eligible splits',()=>{
  const ids = Object.keys(addons);
  let count=0;
  for (const scenario of ['regular','offer']) for(const packageId of Object.keys(packages))
  for (let mask=0;mask<2**ids.length;mask++) for (const extraPages of [0,2]) {
    const addonIds=ids.filter((_,i)=>mask&(1<<i));
    let before;
    for(const care of Object.keys(carePlans)) {
      const q=estimate({catalogVersion,packageId,addonIds,extraPages,care},scenario);
      const {pricedWork:p,illustrativeMilestonesPaise:split}=q;
      assert.equal(q.monthlyPaise,carePlans[care]*100);
      assert.ok(p.maxPaise===null || p.maxPaise>=p.minPaise);
      if(before) assert.deepEqual(p,before);
      before=p;
      if(q.pending.length || p.kind!=='fixed') assert.equal(split,null);
      else assert.equal(Object.values(split).reduce((a,b)=>a+b,0),p.minPaise);
      count++;
    }
  }
  assert.equal(count,10240);
});
