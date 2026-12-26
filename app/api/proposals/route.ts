import { getDatabase } from '../../../server/db';
import { Prisma } from '../../../generated/prisma/client';
import { RequestError } from '../../../pricing/estimate.ts';
import { submitProposal, type SaveProposal } from '../../../server/proposals.ts';

export const runtime = 'nodejs';

const save: SaveProposal = async (data) => {
  try {
    const { proposal } = getDatabase();
    const { count } = await proposal.createMany({ data, skipDuplicates: true });
    const record = await proposal.findUniqueOrThrow({
      where: { idempotencyKey: data.idempotencyKey },
      select: { reference: true, requestHash: true, createdAt: true },
    });
    return { record, created: count === 1 };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ['P1001', 'P1002', 'P1017', 'P2024'].includes(error.code)) {
      throw new RequestError('Proposal storage is currently unavailable. Please try again.', 503);
    }
    throw error;
  }
};

export function POST(request: Request) {
  return submitProposal(request, save);
}
