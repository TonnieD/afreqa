-- Preserve ClickEvent analytics when an Event is deleted
ALTER TABLE "ClickEvent" DROP CONSTRAINT "ClickEvent_eventId_fkey";
ALTER TABLE "ClickEvent" ALTER COLUMN "eventId" DROP NOT NULL;
ALTER TABLE "ClickEvent" ADD CONSTRAINT "ClickEvent_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;
