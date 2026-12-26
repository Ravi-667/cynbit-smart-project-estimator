import {estimate} from './pricing/estimate.ts';
import {catalogVersion} from './pricing/catalog.ts';
const selection = {catalogVersion, packageId:'business', addonIds:['landing'], extraPages:0, care:'growth'};
const money = amount => (amount/100).toLocaleString('en-IN',{style:'currency',currency:'INR'});
for (const input of [selection,{...selection,extraPages:2},{...selection,addonIds:['landing','api']},{...selection,packageId:'ecommerce',addonIds:['gateway']}]) {
  const q = estimate(input,'offer');
  const p = q.pricedWork;
  console.log('\n'+q.lines.map(x=>x.name).join(' + '));
  console.log('Priced work',p.kind==='from'?'from':'',money(p.minPaise),p.kind==='range'?'to '+money(p.maxPaise):'');
  console.log('Monthly care',money(q.monthlyPaise));
  if (q.pending.length) console.log('Excluded pending review',q.pending.join(', '));
  if (q.illustrativeMilestonesPaise) console.log('Estimated payments',Object.values(q.illustrativeMilestonesPaise).map(money).join(' / '));
  console.log(q.notice,q.exclusions.join(' · '));
}
