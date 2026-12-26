import { addons, packages, extraPage, carePlans, catalogVersion } from './catalog.ts';

export type Selection = {
  catalogVersion: string;
  packageId: keyof typeof packages;
  addonIds: (keyof typeof addons)[];
  extraPages: number;
  care: keyof typeof carePlans;
};
export type Scenario = 'regular' | 'offer';
export class RequestError extends Error {
  status: number;
  constructor(message: string, status = 422) {
    super(message);
    this.status = status;
  }
}
function isKey<T extends object>(obj: T, key: unknown): key is keyof T {
  return typeof key === 'string' && Object.hasOwn(obj, key);
}
export function parseSelection(raw: unknown): Selection {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new RequestError('Expected a selection object');
  const fields = ['catalogVersion', 'packageId', 'addonIds', 'extraPages', 'care'];
  if (Object.keys(raw).some(k => !fields.includes(k)) || !fields.every(k => Object.hasOwn(raw,k))) {
    throw new RequestError('Provide exactly the five selection fields');
  }
  const data = raw as Record<string, unknown>;
  const { packageId, addonIds, extraPages, care } = data;
  if (typeof data.catalogVersion !== 'string') throw new RequestError('Invalid catalog version');
  if (data.catalogVersion !== catalogVersion) throw new RequestError('Prices changed. Reload and review the estimate.',409);
  if (!isKey(packages,packageId) || !isKey(carePlans,care)) throw new RequestError('Unknown package or care plan');
  // 50 is a demo input guard, not a Cynbit limit. Larger jobs need manual scope review.
  if (typeof extraPages !== 'number' || !Number.isInteger(extraPages) || extraPages < 0 || extraPages > 50) {
    throw new RequestError('Enter a whole number of extra pages from 0 to 50 for this demo');
  }
  if (!Array.isArray(addonIds) || addonIds.length > Object.keys(addons).length) throw new RequestError('Invalid add-on list');
  const ids: Selection['addonIds'] = [];
  for (const id of addonIds) {
    if (!isKey(addons,id) || ids.includes(id)) throw new RequestError('Unknown or repeated add-on');
    ids.push(id);
  }
  return { catalogVersion, packageId, extraPages, addonIds:ids, care };
}

type Line = { name:string; kind:'fixed'|'range'|'from'|'quote'|'review'; minPaise:number|null; maxPaise:number|null };
// Policy choice for the prototype. Confirm how add-ons are billed with Cynbit before rollout.
function splitPaise(total:number) {
  const confirmation = Math.round(total*50/100);
  const design = Math.round(total*30/100);
  return {confirmation,design,handover:total-confirmation-design};
}

// Let the server choose the pricing scenario. Do not pass a user-supplied total or discount.
// 'offer' is a conditional illustration using the December snapshot, never a live offer check.
export function estimate(raw: unknown, scenario: Scenario = 'regular') {
  if (scenario !== 'regular' && scenario !== 'offer') throw new RequestError('Unknown scenario');
  const s = parseSelection(raw);
  const base = packages[s.packageId];
  const basePaise = base[scenario]*100;
  const lines:Line[] = [{
    name:base.name, kind:base.kind, minPaise:basePaise, maxPaise:base.kind==='fixed'?basePaise:null
  }];
  if (s.extraPages > 0) {
    lines.push({name:'Additional pages × '+s.extraPages, kind:'range',
      minPaise:s.extraPages*extraPage.min*100, maxPaise:s.extraPages*extraPage.max*100});
  }
  for (const id of s.addonIds) {
    const item = addons[id];
    const overlap = (id==='gateway' && s.packageId==='ecommerce') || (id==='cms' && s.packageId==='pro');
    if (overlap) {
      lines.push({kind:'review',name:item.name+' may overlap with the package. Confirm any extra scope.',
        minPaise:null, maxPaise:null});
    } else if (item.kind==='quote') {
      lines.push({kind:'quote',name:item.name,minPaise:null,maxPaise:null});
    } else {
      lines.push({kind:item.kind,name:item.name,minPaise:item.amount*100,
        maxPaise:item.kind==='fixed'?item.amount*100:null});
    }
  }
  const pending = lines.filter(x=>x.kind==='quote'||x.kind==='review').map(x=>x.name);
  // The range describes only priced work. Pending rows remain visible and unpriced.
  const priced = lines.filter(x=>x.minPaise!==null);
  const minPaise = priced.reduce((sum,x)=>sum+Number(x.minPaise),0);
  const maxPaise = priced.some(x=>x.maxPaise===null) ? null : priced.reduce((sum,x)=>sum+Number(x.maxPaise),0);
  const kind = maxPaise===null ? 'from' : maxPaise===minPaise ? 'fixed' : 'range';
  return {
    catalogVersion,scenario,currency:'INR',lines,pricedWork:{kind,minPaise,maxPaise},pending,
    monthlyPaise:carePlans[s.care]*100,
    illustrativeMilestonesPaise:kind==='fixed' && pending.length===0 ? splitPaise(minPaise) : null,
    exclusions:['GST as applicable','Domain and hosting unless agreed','Third-party and transaction fees where applicable'],
    notice:(scenario==='offer'?'Launch pricing is conditional on eligibility and available slots. ':'')+
      'Illustrative estimate only. Scope and final quotation require confirmation.'
  };
}
