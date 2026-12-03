import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { shiftTrafficDay, taipeiDay, trafficRanges, type TrafficRange } from "./site-traffic";

type Count = { views: number; visitors: number };
type DayCount = Count & { day: string };
type Ranked = { key: string; count: number };
let lastPruneDay = "";

export async function recordSiteView(view: { id: string; visitor: string; path: string; source: string | null }) {
  const day = taipeiDay();
  const visitor = createHash("sha256").update(view.visitor).digest("hex");
  await prisma.$executeRaw`
    INSERT INTO "SiteTrafficView" ("id", "day", "visitor", "path", "source")
    VALUES (${view.id}::uuid, ${day}::date, ${visitor}, ${view.path}, ${view.source}) ON CONFLICT ("id") DO NOTHING`;
  if (lastPruneDay !== day) {
    lastPruneDay = day;
    await prisma.$executeRaw`DELETE FROM "SiteTrafficView" WHERE "day" < ${shiftTrafficDay(day, -89)}::date`
      .catch(() => { lastPruneDay = ""; });
  }
}

export async function getSiteTraffic(range: TrafficRange) {
  const today = taipeiDay();
  const count = trafficRanges[range];
  const start = shiftTrafficDay(today, 1 - count);
  const [totals, daily, pages, sources] = await Promise.all([
    prisma.$queryRaw<Count[]>`
      SELECT COUNT(*)::int AS views, COUNT(DISTINCT "visitor")::int AS visitors
      FROM "SiteTrafficView" WHERE "day" BETWEEN ${start}::date AND ${today}::date`,
    prisma.$queryRaw<DayCount[]>`
      SELECT "day"::text AS day, COUNT(*)::int AS views, COUNT(DISTINCT "visitor")::int AS visitors
      FROM "SiteTrafficView" WHERE "day" BETWEEN ${start}::date AND ${today}::date GROUP BY "day" ORDER BY "day"`,
    prisma.$queryRaw<Ranked[]>`
      SELECT "path" AS key, COUNT(*)::int AS count
      FROM "SiteTrafficView" WHERE "day" BETWEEN ${start}::date AND ${today}::date GROUP BY "path" ORDER BY count DESC, key LIMIT 10`,
    prisma.$queryRaw<Ranked[]>`
      SELECT "source" AS key, COUNT(*)::int AS count
      FROM "SiteTrafficView" WHERE "day" BETWEEN ${start}::date AND ${today}::date AND "source" IS NOT NULL
      GROUP BY "source" ORDER BY count DESC, key LIMIT 10`
  ]);
  const days = new Map(daily.map(row => [row.day, row]));
  return {
    ...totals[0], start, today, pages, sources,
    days: Array.from({ length: count }, (_, i) => {
      const day = shiftTrafficDay(start, i);
      return days.get(day) ?? { day, visitors: 0, views: 0 };
    })
  };
}
