-- Add SENDING (lease claim) and SKIPPED (allow-list skip) to RecipientStatus
ALTER TYPE "RecipientStatus" ADD VALUE IF NOT EXISTS 'SENDING';
ALTER TYPE "RecipientStatus" ADD VALUE IF NOT EXISTS 'SKIPPED';
