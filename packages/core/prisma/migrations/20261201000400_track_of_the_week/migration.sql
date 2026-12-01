-- Add TrackProvider enum and TrackOfTheWeek table
CREATE TYPE "TrackProvider" AS ENUM ('SPOTIFY', 'SOUNDCLOUD', 'YOUTUBE');

CREATE TABLE "TrackOfTheWeek" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "artist" VARCHAR(120) NOT NULL,
    "provider" "TrackProvider" NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "embedId" TEXT NOT NULL,
    "note" VARCHAR(280),
    "coverUrl" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackOfTheWeek_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TrackOfTheWeek_status_startsAt_idx" ON "TrackOfTheWeek"("status", "startsAt");
CREATE INDEX "TrackOfTheWeek_startsAt_idx" ON "TrackOfTheWeek"("startsAt");
