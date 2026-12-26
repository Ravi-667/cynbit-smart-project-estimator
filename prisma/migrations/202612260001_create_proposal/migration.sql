CREATE TYPE "PricingScenario" AS ENUM ('regular', 'offer');

CREATE TABLE "Proposal" (
    "reference" UUID NOT NULL,
    "idempotencyKey" UUID NOT NULL,
    "requestHash" CHAR(64) NOT NULL,
    "projectName" VARCHAR(100) NOT NULL,
    "requirements" VARCHAR(2000) NOT NULL,
    "contactName" VARCHAR(80),
    "contactEmail" VARCHAR(254),
    "packageId" TEXT NOT NULL,
    "addonIds" TEXT[] NOT NULL,
    "extraPages" INTEGER NOT NULL CHECK ("extraPages" BETWEEN 0 AND 50),
    "care" TEXT NOT NULL,
    "scenario" "PricingScenario" NOT NULL,
    "priceSnapshot" JSONB NOT NULL,
    "pendingItems" TEXT[] NOT NULL,
    "catalogVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Proposal_pkey" PRIMARY KEY ("reference")
);

CREATE UNIQUE INDEX "Proposal_idempotencyKey_key" ON "Proposal"("idempotencyKey");
