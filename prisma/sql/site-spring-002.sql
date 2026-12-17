CREATE TABLE IF NOT EXISTS "SiteDataMigration" (
  "key" TEXT PRIMARY KEY,
  "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Record the import atomically, even if an editor already created this slug.
-- Future builds must not resurrect a deleted or renamed category.
WITH first_import AS (
  INSERT INTO "SiteDataMigration" ("key") VALUES ('spring-category-002')
  ON CONFLICT DO NOTHING RETURNING "key"
)
INSERT INTO "Category" ("id", "slug", "name", "description", "updatedAt")
SELECT 'site-spring-002', 'spring', '新春斗方', '以原創神明插畫，為新年添一份祝福。', CURRENT_TIMESTAMP
FROM first_import
ON CONFLICT ("slug") DO NOTHING;
