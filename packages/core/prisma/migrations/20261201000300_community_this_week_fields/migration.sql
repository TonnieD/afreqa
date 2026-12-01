-- Rename CommunityEvent.linkUrl to nullable ticketUrl and add infoUrl, headliner, performers
ALTER TABLE "CommunityEvent" RENAME COLUMN "linkUrl" TO "ticketUrl";
ALTER TABLE "CommunityEvent" ALTER COLUMN "ticketUrl" DROP NOT NULL;
ALTER TABLE "CommunityEvent" ADD COLUMN "infoUrl" TEXT;
ALTER TABLE "CommunityEvent" ADD COLUMN "headliner" VARCHAR(60);
ALTER TABLE "CommunityEvent" ADD COLUMN "performers" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
