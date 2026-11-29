-- AlterTable: Event CMS fields
ALTER TABLE "Event" ADD COLUMN "heroImageUrl" TEXT;
ALTER TABLE "Event" ADD COLUMN "isFeatured" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Event" ADD COLUMN "pastSummary" TEXT;
ALTER TABLE "Event" ADD COLUMN "photosUrl" TEXT;
ALTER TABLE "Event" ADD COLUMN "lineupDroppingSoon" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable: TicketPhase description
ALTER TABLE "TicketPhase" ADD COLUMN "description" TEXT;

-- CreateIndex
CREATE INDEX "Event_isFeatured_idx" ON "Event"("isFeatured");

-- Migrate legacy HTML comment markers out of Event.description (safe on empty or legacy DBs)
UPDATE "Event"
SET "lineupDroppingSoon" = true
WHERE "description" LIKE '%<!-- LINEUP_DROPPING_SOON -->%';

UPDATE "Event"
SET "photosUrl" = NULLIF(TRIM((REGEXP_MATCH("description", '<!--\s*PHOTOS_URL:\s*(https://[^>\s]+)\s*-->'))[1]), '')
WHERE "photosUrl" IS NULL
  AND "description" ~ '<!--\s*PHOTOS_URL:\s*https://';

UPDATE "Event"
SET "description" = TRIM(
  REGEXP_REPLACE(
    REGEXP_REPLACE(
      REGEXP_REPLACE(
        REGEXP_REPLACE("description", '<!--\s*LINEUP_DROPPING_SOON\s*-->', '', 'g'),
        '<!--\s*PHOTOS_URL:.*?-->', '', 'g'
      ),
      '<!--\s*TABLE_BOOKING.*?-->', '', 'g'
    ),
    '<!--\s*PHASE_DESCRIPTIONS:.*?-->', '', 'g'
  )
)
WHERE "description" LIKE '%<!--%';
