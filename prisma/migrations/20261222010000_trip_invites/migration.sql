-- CreateEnum
CREATE TYPE "EmailDeliveryStatus" AS ENUM ('SENT', 'FAILED', 'SKIPPED');

-- AlterTable: add nullable, backfill existing trips, then enforce NOT NULL.
ALTER TABLE "Trip" ADD COLUMN     "inviteCode" TEXT;

-- 10 chars from a 32-symbol alphabet without 0/O/1/I (same as the app's
-- generator). The correlated reference to "Trip"."id" makes Postgres evaluate
-- the subquery per row, so every trip gets its own code.
UPDATE "Trip" SET "inviteCode" = (
  SELECT string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 32)::int, 1), '')
  FROM generate_series(1, 10)
  WHERE "Trip"."id" IS NOT NULL
);

ALTER TABLE "Trip" ALTER COLUMN "inviteCode" SET NOT NULL;

-- CreateTable
CREATE TABLE "TripInvite" (
    "id" SERIAL NOT NULL,
    "tripId" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "invitedById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "emailStatus" "EmailDeliveryStatus" NOT NULL,

    CONSTRAINT "TripInvite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TripInvite_email_idx" ON "TripInvite"("email");

-- CreateIndex
CREATE UNIQUE INDEX "TripInvite_tripId_email_key" ON "TripInvite"("tripId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "Trip_inviteCode_key" ON "Trip"("inviteCode");

-- AddForeignKey
ALTER TABLE "TripInvite" ADD CONSTRAINT "TripInvite_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripInvite" ADD CONSTRAINT "TripInvite_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

