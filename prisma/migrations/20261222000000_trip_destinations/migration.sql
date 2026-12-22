-- CreateTable
CREATE TABLE "TripDestination" (
    "id" SERIAL NOT NULL,
    "tripId" INTEGER NOT NULL,
    "destinationId" INTEGER NOT NULL,
    "addedById" INTEGER NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TripDestination_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TripDestination_tripId_idx" ON "TripDestination"("tripId");

-- CreateIndex
CREATE UNIQUE INDEX "TripDestination_tripId_destinationId_key" ON "TripDestination"("tripId", "destinationId");

-- AddForeignKey
ALTER TABLE "TripDestination" ADD CONSTRAINT "TripDestination_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripDestination" ADD CONSTRAINT "TripDestination_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripDestination" ADD CONSTRAINT "TripDestination_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Backfill: until now the mobile app linked a destination to a trip by creating
-- a placeholder ItineraryItem. Carry those links over, attributed to the trip
-- owner (who proposed each one was never recorded).
INSERT INTO "TripDestination" ("tripId", "destinationId", "addedById", "addedAt")
SELECT DISTINCT ON (i."tripId", i."destinationId") i."tripId", i."destinationId", o."userId", CURRENT_TIMESTAMP
FROM "ItineraryItem" i
JOIN "TripParticipant" o ON o."tripId" = i."tripId" AND o."role" = 'OWNER'
ORDER BY i."tripId", i."destinationId", i."id"
ON CONFLICT ("tripId", "destinationId") DO NOTHING;
