import { getDatabase } from '../../../server/db';
import { submitProposal, type SaveProposal } from '../../../server/proposals.ts';

export const runtime = 'nodejs';

const save: SaveProposal = async (data) => {
  const { proposal } = getDatabase();
  const { count } = await proposal.createMany({ data, skipDuplicates: true });
  const record = await proposal.findUniqueOrThrow({
    where: { idempotencyKey: data.idempotencyKey },
    select: { reference: true, requestHash: true, createdAt: true },
  });
  return { record, created: count === 1 };
};

export function POST(request: Request) {
  return submitProposal(request, save);
}
