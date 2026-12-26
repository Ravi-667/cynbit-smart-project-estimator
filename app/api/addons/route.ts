import { addons, catalogVersion, extraPage } from '../../../pricing/catalog.ts';

export function GET() {
  return Response.json({ catalogVersion, currency: 'INR', addons, extraPage });
}
