-- Add campaign skippedCount, recipient lease claimedAt, and rolling 24h EmailHourlyUsage table
ALTER TABLE "Campaign" ADD COLUMN "skippedCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "CampaignRecipient" ADD COLUMN "claimedAt" TIMESTAMP(3);

CREATE TABLE "EmailHourlyUsage" (
    "bucketHour" TIMESTAMP(3) NOT NULL,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmailHourlyUsage_pkey" PRIMARY KEY ("bucketHour")
);
