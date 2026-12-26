import { createHash } from 'node:crypto';
import { z } from 'zod';
import { estimate, parseSelection, RequestError, type Selection } from '../pricing/estimate.ts';
import { errorResponse, readJson } from './http.ts';
import { pricingScenario } from './pricing.ts';

const keySchema = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max).refine(
  (value) => value.isWellFormed() && !value.includes('\u0000'),
  { message: 'Remove unsupported characters from this field.' },
);
const demoEmail = z.email().max(254).refine((email) => /@example\.(com|net|org)$/i.test(email), {
  message: 'Use a fictional email at example.com, example.net, or example.org.',
});
const proposalSchema = z.strictObject({
  selection: z.unknown(),
  scenario: z.enum(['regular', 'offer']).optional(),
  projectName: text(100),
  requirements: text(2000),
  contactName: text(80).optional(),
  contactEmail: z.string().trim().pipe(demoEmail).optional(),
});

type Quote = ReturnType<typeof estimate>;
export type ProposalInput = Selection & {
  idempotencyKey: string;
  requestHash: string;
  projectName: string;
  requirements: string;
  contactName?: string;
  contactEmail?: string;
  scenario: Quote['scenario'];
  priceSnapshot: Quote;
  pendingItems: string[];
};

export type SaveProposal = (data: ProposalInput) => Promise<{
  record: { reference: string; requestHash: string; createdAt: Date };
  created: boolean;
}>;

export async function submitProposal(request: Request, save: SaveProposal) {
  try {
    const key = keySchema.safeParse(request.headers.get('idempotency-key'));
    if (!key.success) throw new RequestError('A valid UUID Idempotency-Key header is required.');
    const body = proposalSchema.safeParse(await readJson(request));
    if (!body.success) {
      const issue = body.error.issues[0];
      throw new RequestError(issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message);
    }

    const { selection, scenario: requestedScenario, ...details } = body.data;
    const parsed = parseSelection(selection);
    const canonical = { ...parsed, addonIds: [...parsed.addonIds].sort() };
    const scenario = pricingScenario(requestedScenario);
    const priceSnapshot = estimate(canonical, scenario);
    const requestHash = createHash('sha256').update(JSON.stringify({ ...canonical, scenario, ...details })).digest('hex');
    const { record, created } = await save({
      ...canonical, ...details, idempotencyKey: key.data.toLowerCase(), requestHash,
      scenario, priceSnapshot, pendingItems: priceSnapshot.pending,
    });
    if (record.requestHash !== requestHash) {
      throw new RequestError('This submission key was already used for a different proposal.', 409);
    }
    return Response.json({ reference: record.reference, createdAt: record.createdAt, replayed: !created }, {
      status: created ? 201 : 200,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
