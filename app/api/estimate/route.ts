import { estimate, RequestError } from '../../../pricing/estimate.ts';
import { errorResponse, readJson } from '../../../server/http.ts';
import { pricingScenario } from '../../../server/pricing.ts';

export async function POST(request: Request) {
  try {
    const query = new URL(request.url).searchParams;
    const scenarios = query.getAll('scenario');
    if (scenarios.length > 1 || [...query.keys()].some((key) => key !== 'scenario')) {
      throw new RequestError('Provide at most one scenario query parameter.');
    }
    return Response.json(estimate(await readJson(request), pricingScenario(scenarios[0])));
  } catch (error) {
    return errorResponse(error);
  }
}
