import { carePlans, catalogVersion, packages } from '../../../pricing/catalog.ts';
import { launchDemoEnabled } from '../../../server/pricing.ts';

export function GET() {
  return Response.json({ catalogVersion, currency: 'INR', packages, carePlans, launchDemoEnabled: launchDemoEnabled() });
}
