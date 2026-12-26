// Public price snapshot from https://cynbit.in/website-development on 26 Dec 2026.
// Rupees here for easy comparison with published rates. Use integer paise for calculations.
// The two scenarios are examples. This file cannot check eligibility or reserve an offer.
export const catalogVersion = '2026-12-26.1';
export const packages = {
  launch:     { name:'Launch Website',         regular:9999,  offer:4999,  kind:'fixed' },
  business:   { name:'Business Website',       regular:17999, offer:9999,  kind:'fixed' },
  pro:        { name:'Business Pro',           regular:29999, offer:19999, kind:'fixed' },
  ecommerce:  { name:'E-commerce Website',     regular:39999, offer:24999, kind:'fixed' },
  custom:     { name:'Custom Web Application', regular:59999, offer:35000, kind:'from' }
} as const;
export const extraPage = { min:750, max:1500 } as const;
export const addons = {
  landing:  { name:'Landing page',              kind:'fixed', amount:2999 },
  redesign: { name:'Website redesign',          kind:'from',  amount:4999 },
  cms:      { name:'Blog or CMS integration',   kind:'from',  amount:2999 },
  gateway:  { name:'Payment gateway setup',     kind:'from',  amount:2499 },
  whatsapp: { name:'WhatsApp automation',       kind:'from',  amount:2999 },
  api:      { name:'Advanced API integration',  kind:'quote' },
  migrate:  { name:'Website migration',         kind:'from',  amount:1999 }
} as const;
export const carePlans = {none:0, basic:499, growth:999, priority:1999} as const;
