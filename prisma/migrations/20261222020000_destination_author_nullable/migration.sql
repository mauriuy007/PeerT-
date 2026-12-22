-- Keep a proposed destination in the trip when its author deletes their account.
ALTER TABLE "TripDestination" DROP CONSTRAINT "TripDestination_addedById_fkey";
ALTER TABLE "TripDestination" ALTER COLUMN "addedById" DROP NOT NULL;
ALTER TABLE "TripDestination" ADD CONSTRAINT "TripDestination_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
