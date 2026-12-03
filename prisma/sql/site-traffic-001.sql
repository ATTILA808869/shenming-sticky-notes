CREATE TABLE IF NOT EXISTS "SiteTrafficView" (
  "id" UUID PRIMARY KEY,
  "day" DATE NOT NULL,
  "visitor" CHAR(64) NOT NULL,
  "path" VARCHAR(150) NOT NULL,
  "source" VARCHAR(150)
);

CREATE INDEX IF NOT EXISTS "SiteTrafficView_day_idx" ON "SiteTrafficView" ("day");
