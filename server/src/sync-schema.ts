import { prisma } from "./lib/prisma.js";

const statements: string[] = [
  `CREATE SCHEMA IF NOT EXISTS "public";`,

  // Enums (idempotent)
  `DO $$ BEGIN CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE "BusinessStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE "BoardScope" AS ENUM ('NATIONAL', 'STATE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE "BoardStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUND_PENDING', 'REFUNDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'REFUND_PENDING';`,
  `DO $$ BEGIN CREATE TYPE "BidStatus" AS ENUM ('PENDING', 'ACTIVE', 'REVERSED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
  `DO $$ BEGIN CREATE TYPE "WebhookEventStatus" AS ENUM ('PROCESSED', 'IGNORED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,

  // Tables (for fresh databases)
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "passwordHash" TEXT,
    "googleId" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "Business" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT,
    "manageTokenHash" TEXT,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "website" TEXT,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "logoUrl" TEXT,
    "country" TEXT NOT NULL DEFAULT 'IN',
    "state" TEXT,
    "city" TEXT,
    "status" "BusinessStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "Board" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scope" "BoardScope" NOT NULL DEFAULT 'NATIONAL',
    "country" TEXT DEFAULT 'IN',
    "state" TEXT,
    "city" TEXT,
    "minBidPaise" BIGINT NOT NULL DEFAULT 10000,
    "bidIncrementPaise" BIGINT NOT NULL DEFAULT 100,
    "status" "BoardStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Board_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "BoardMembership" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "totalSpendPaise" BIGINT NOT NULL DEFAULT 0,
    "lastBidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BoardMembership_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "Payment" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "initiatedById" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'razorpay',
    "providerOrderId" TEXT,
    "providerPaymentId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "amountPaise" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "failureReason" TEXT,
    "providerRefundId" TEXT,
    "refundReason" TEXT,
    "refundedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "Bid" (
    "id" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "amountPaise" BIGINT NOT NULL,
    "status" "BidStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Bid_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "Click" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Click_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "AuthSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "PaymentWebhookEvent" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "providerOrderId" TEXT,
    "providerPaymentId" TEXT,
    "status" "WebhookEventStatus" NOT NULL,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PaymentWebhookEvent_pkey" PRIMARY KEY ("id")
  );`,

  // Column/default/nullability catch-up for DBs initialized from prisma/migrations
  `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "name" TEXT;`,
  `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "googleId" TEXT;`,
  `ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;`,

  `ALTER TABLE "Business" ALTER COLUMN "ownerId" DROP NOT NULL;`,
  `ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "manageTokenHash" TEXT;`,
  `ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "contactEmail" TEXT;`,
  `ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "contactPhone" TEXT;`,
  `ALTER TABLE "Business" ALTER COLUMN "website" DROP NOT NULL;`,
  `ALTER TABLE "Business" ALTER COLUMN "logoUrl" DROP NOT NULL;`,
  `ALTER TABLE "Business" ALTER COLUMN "state" DROP NOT NULL;`,
  `ALTER TABLE "Business" ALTER COLUMN "city" DROP NOT NULL;`,
  `ALTER TABLE "Business" ALTER COLUMN "country" SET DEFAULT 'IN';`,
  `ALTER TABLE "Business" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';`,

  `ALTER TABLE "Board" ADD COLUMN IF NOT EXISTS "scope" "BoardScope" NOT NULL DEFAULT 'NATIONAL';`,
  `ALTER TABLE "Board" ALTER COLUMN "country" SET DEFAULT 'IN';`,
  `ALTER TABLE "Board" ADD COLUMN IF NOT EXISTS "minBidPaise" BIGINT NOT NULL DEFAULT 10000;`,
  `ALTER TABLE "Board" ADD COLUMN IF NOT EXISTS "bidIncrementPaise" BIGINT NOT NULL DEFAULT 100;`,

  `ALTER TABLE "BoardMembership" ADD COLUMN IF NOT EXISTS "totalSpendPaise" BIGINT NOT NULL DEFAULT 0;`,
  `ALTER TABLE "BoardMembership" ADD COLUMN IF NOT EXISTS "lastBidAt" TIMESTAMP(3);`,

  `ALTER TABLE "Payment" ALTER COLUMN "initiatedById" DROP NOT NULL;`,
  `ALTER TABLE "Payment" ALTER COLUMN "provider" SET DEFAULT 'razorpay';`,
  `ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "providerOrderId" TEXT;`,
  `ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "providerPaymentId" TEXT;`,
  `ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "failureReason" TEXT;`,
  `ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "providerRefundId" TEXT;`,
  `ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "refundReason" TEXT;`,
  `ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "refundedAt" TIMESTAMP(3);`,
  `ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);`,

  `ALTER TABLE "Bid" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';`,

  // Drop obsolete indexes from older migrations
  `DROP INDEX IF EXISTS "Board_country_state_city_idx";`,
  `DROP INDEX IF EXISTS "BoardMembership_boardId_key";`,
  `DROP INDEX IF EXISTS "Payment_provider_providerOrderId_key";`,

  // Indexes
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_googleId_key" ON "User"("googleId");`,
  `CREATE INDEX IF NOT EXISTS "User_status_idx" ON "User"("status");`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "Category_slug_key" ON "Category"("slug");`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "Business_manageTokenHash_key" ON "Business"("manageTokenHash");`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Business_slug_key" ON "Business"("slug");`,
  `CREATE INDEX IF NOT EXISTS "Business_ownerId_idx" ON "Business"("ownerId");`,
  `CREATE INDEX IF NOT EXISTS "Business_categoryId_idx" ON "Business"("categoryId");`,
  `CREATE INDEX IF NOT EXISTS "Business_status_idx" ON "Business"("status");`,
  `CREATE INDEX IF NOT EXISTS "Business_manageTokenHash_idx" ON "Business"("manageTokenHash");`,
  `CREATE INDEX IF NOT EXISTS "Business_city_state_country_idx" ON "Business"("city", "state", "country");`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "Board_key_key" ON "Board"("key");`,
  `CREATE INDEX IF NOT EXISTS "Board_categoryId_idx" ON "Board"("categoryId");`,
  `CREATE INDEX IF NOT EXISTS "Board_scope_state_idx" ON "Board"("scope", "state");`,
  `CREATE INDEX IF NOT EXISTS "Board_status_idx" ON "Board"("status");`,

  `CREATE INDEX IF NOT EXISTS "BoardMembership_businessId_idx" ON "BoardMembership"("businessId");`,
  `CREATE INDEX IF NOT EXISTS "BoardMembership_boardId_idx" ON "BoardMembership"("boardId");`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "BoardMembership_businessId_boardId_key" ON "BoardMembership"("businessId", "boardId");`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "Payment_providerOrderId_key" ON "Payment"("providerOrderId");`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Payment_providerPaymentId_key" ON "Payment"("providerPaymentId");`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");`,
  `CREATE INDEX IF NOT EXISTS "Payment_businessId_idx" ON "Payment"("businessId");`,
  `CREATE INDEX IF NOT EXISTS "Payment_membershipId_idx" ON "Payment"("membershipId");`,
  `CREATE INDEX IF NOT EXISTS "Payment_initiatedById_idx" ON "Payment"("initiatedById");`,
  `CREATE INDEX IF NOT EXISTS "Payment_status_idx" ON "Payment"("status");`,
  `CREATE INDEX IF NOT EXISTS "Payment_expiresAt_idx" ON "Payment"("expiresAt");`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "Bid_paymentId_key" ON "Bid"("paymentId");`,
  `CREATE INDEX IF NOT EXISTS "Bid_membershipId_status_idx" ON "Bid"("membershipId", "status");`,

  `CREATE INDEX IF NOT EXISTS "Click_businessId_createdAt_idx" ON "Click"("businessId", "createdAt");`,
  `CREATE INDEX IF NOT EXISTS "Click_boardId_createdAt_idx" ON "Click"("boardId", "createdAt");`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");`,
  `CREATE INDEX IF NOT EXISTS "AuthSession_userId_idx" ON "AuthSession"("userId");`,
  `CREATE INDEX IF NOT EXISTS "AuthSession_familyId_idx" ON "AuthSession"("familyId");`,
  `CREATE INDEX IF NOT EXISTS "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");`,

  `CREATE INDEX IF NOT EXISTS "PaymentWebhookEvent_providerOrderId_idx" ON "PaymentWebhookEvent"("providerOrderId");`,
  `CREATE INDEX IF NOT EXISTS "PaymentWebhookEvent_providerPaymentId_idx" ON "PaymentWebhookEvent"("providerPaymentId");`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "PaymentWebhookEvent_provider_eventId_key" ON "PaymentWebhookEvent"("provider", "eventId");`,

  // Foreign Keys (re-applied cleanly to match onDelete rules in schema.prisma)
  `ALTER TABLE "Business" DROP CONSTRAINT IF EXISTS "Business_ownerId_fkey";`,
  `ALTER TABLE "Business" ADD CONSTRAINT "Business_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;`,

  `ALTER TABLE "Business" DROP CONSTRAINT IF EXISTS "Business_categoryId_fkey";`,
  `ALTER TABLE "Business" ADD CONSTRAINT "Business_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;`,

  `ALTER TABLE "Board" DROP CONSTRAINT IF EXISTS "Board_categoryId_fkey";`,
  `ALTER TABLE "Board" ADD CONSTRAINT "Board_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;`,

  `ALTER TABLE "BoardMembership" DROP CONSTRAINT IF EXISTS "BoardMembership_businessId_fkey";`,
  `ALTER TABLE "BoardMembership" ADD CONSTRAINT "BoardMembership_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "BoardMembership" DROP CONSTRAINT IF EXISTS "BoardMembership_boardId_fkey";`,
  `ALTER TABLE "BoardMembership" ADD CONSTRAINT "BoardMembership_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "Board"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_businessId_fkey";`,
  `ALTER TABLE "Payment" ADD CONSTRAINT "Payment_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_membershipId_fkey";`,
  `ALTER TABLE "Payment" ADD CONSTRAINT "Payment_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "BoardMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_initiatedById_fkey";`,
  `ALTER TABLE "Payment" ADD CONSTRAINT "Payment_initiatedById_fkey" FOREIGN KEY ("initiatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;`,

  `ALTER TABLE "Bid" DROP CONSTRAINT IF EXISTS "Bid_membershipId_fkey";`,
  `ALTER TABLE "Bid" ADD CONSTRAINT "Bid_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "BoardMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "Bid" DROP CONSTRAINT IF EXISTS "Bid_paymentId_fkey";`,
  `ALTER TABLE "Bid" ADD CONSTRAINT "Bid_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "Click" DROP CONSTRAINT IF EXISTS "Click_businessId_fkey";`,
  `ALTER TABLE "Click" ADD CONSTRAINT "Click_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "Click" DROP CONSTRAINT IF EXISTS "Click_boardId_fkey";`,
  `ALTER TABLE "Click" ADD CONSTRAINT "Click_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "Board"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,

  `ALTER TABLE "AuthSession" DROP CONSTRAINT IF EXISTS "AuthSession_userId_fkey";`,
  `ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,
];

export async function syncSchema(): Promise<void> {
  console.log("Syncing PostgreSQL schema to match prisma/schema.prisma...");
  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }
  console.log("Schema sync completed successfully.");
}

if (process.argv[1]?.endsWith("sync-schema.ts")) {
  syncSchema()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Schema sync error:", err);
      process.exit(1);
    });
}
