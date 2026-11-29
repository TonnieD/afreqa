-- Add CommunityEvent table for "EDM Events This Weekend" listings
CREATE TABLE "CommunityEvent" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "organiser" VARCHAR(80) NOT NULL,
    "venueName" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "genres" TEXT,
    "priceNote" TEXT,
    "linkUrl" TEXT NOT NULL,
    "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CommunityEvent_status_startsAt_idx" ON "CommunityEvent"("status", "startsAt");
CREATE INDEX "CommunityEvent_startsAt_idx" ON "CommunityEvent"("startsAt");
