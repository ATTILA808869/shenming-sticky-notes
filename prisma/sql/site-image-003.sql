-- Uploaded admin images live here as files of their own, served from /media/<id>.webp.
-- Adds one table; no existing table or row is changed.
CREATE TABLE IF NOT EXISTS "SiteImage" (
  "id" VARCHAR(32) PRIMARY KEY,
  "mime" VARCHAR(32) NOT NULL,
  "bytes" BYTEA NOT NULL,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
