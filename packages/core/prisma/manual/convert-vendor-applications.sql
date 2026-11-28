-- Optional manual migration script for older databases that already have
-- legacy ContactMessage rows prefixed with "[VENDOR APPLICATION]".
-- Fresh databases using the baseline migration do NOT need to run this.

UPDATE "ContactMessage"
SET "topic" = 'VENDOR',
    "message" = TRIM(REGEXP_REPLACE("message", '^\[VENDOR APPLICATION\]\s*', ''))
WHERE "message" LIKE '[VENDOR APPLICATION]%';
