import { RequestError, type Scenario } from '../pricing/estimate.ts';

export function launchDemoEnabled() {
  return process.env.ENABLE_LAUNCH_DEMO !== 'false';
}

export function pricingScenario(value: unknown): Scenario {
  if (value === undefined || value === 'regular') return 'regular';
  if (value !== 'offer') throw new RequestError('Unknown pricing scenario.');
  if (!launchDemoEnabled()) throw new RequestError('The launch pricing demonstration is disabled.');
  return 'offer';
}
