import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { RequestError } from '../pricing/estimate.ts';

const database = globalThis as typeof globalThis & { estimatorPrisma?: PrismaClient };

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new RequestError('Proposal storage is currently unavailable. Please try again.', 503);
  return database.estimatorPrisma ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: 4, connectionTimeoutMillis: 4000 }),
  });
}
