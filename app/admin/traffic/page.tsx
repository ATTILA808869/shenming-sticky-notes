import Link from "next/link";
import { getSiteTraffic } from "@/lib/site-traffic-data";
import { trafficRange, type TrafficRange } from "@/lib/site-traffic";
import { requireSiteAdmin } from "@/lib/site-admin";
import { AdminHeader } from "../AdminHeader";

export const metadata = { title: "流量統計", robots: { index: false, follow: false } };

const ranges: [TrafficRange, string][] = [["today", "今日"], ["7", "近 7 天"], ["30", "近 30 天"]];
const number = new Intl.NumberFormat("zh-TW");
const labels: Record<string, string> = {
  "/": "首頁", "/paper-art": "紙藝試搭", "/games/nezha": "神明 Q 仙傳（已封存）", "/about": "關於我們", "/contact": "聯絡我們",
  "/blog": "文章布告", "/categories": "商品類別", "/products": "商品列表",
  direct: "直接／無來源資訊", "instagram.com": "Instagram", "facebook.com": "Facebook"
};

function Ranking({ title, unit, entries }: { title: string; unit: string; entries: { key: string; count: number }[] }) {
  return (
    <section className="temple-card min-w-0 p-4 sm:p-6">
      <h3 className="text-lg font-bold text-temple-ink">{title}</h3>
      {entries.length ? (
        <table className="mt-3 w-full table-fixed text-left text-sm">
          <thead className="text-neutral-600"><tr><th scope="col" className="py-2 font-semibold">{title}</th><th scope="col" className="w-24 py-2 text-right font-semibold">{unit}</th></tr></thead>
          <tbody className="divide-y divide-orange-100 border-t border-orange-100">
            {entries.map(({ key, count }) => <tr key={key}>
              <th scope="row" className="break-all py-2 pr-3 font-medium">{Object.hasOwn(labels, key) ? labels[key] : key}</th>
              <td className="py-2 text-right tabular-nums">{number.format(count)}</td>
            </tr>)}
          </tbody>
        </table>
      ) : <p className="mt-3 text-sm text-neutral-600">尚無資料。</p>}
    </section>
  );
}

export default async function TrafficPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireSiteAdmin("traffic");
  const range = trafficRange((await searchParams).range);
  const report = await getSiteTraffic(range).catch(() => null);
  const maxViews = Math.max(1, ...(report?.days ?? []).map(day => day.views));

  return (
    <main className="container grid gap-6 py-10">
      <AdminHeader section="traffic" />
      <section className="temple-card min-w-0 p-4 sm:p-6" aria-labelledby="traffic-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="traffic-title" className="text-2xl font-black">網站流量</h2>
          <nav className="flex flex-wrap gap-1.5" aria-label="統計期間">
            {ranges.map(([id, label]) => <Link key={id} href={`/admin/traffic?range=${id}`} scroll={false}
              aria-current={id === range ? "page" : undefined} className={id === range ? "btn-primary" : "btn-secondary"}>{label}</Link>)}
          </nav>
        </div>
        {report ? <>
          <p className="mt-3 text-sm text-neutral-600">
            <time dateTime={report.start}>{report.start}</time>{report.start !== report.today && <> 至 <time dateTime={report.today}>{report.today}</time></>}
            {" · 台灣時間"}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-4 border-y border-orange-100 py-4">
            <div><dt className="text-sm text-neutral-600" title="依匿名瀏覽器識別估算">訪客數（估算）</dt><dd className="text-3xl font-black tabular-nums">{number.format(report.visitors)}</dd></div>
            <div><dt className="text-sm text-neutral-600">瀏覽次數</dt><dd className="text-3xl font-black tabular-nums">{number.format(report.views)}</dd></div>
          </dl>
          {report.views === 0 ? <p className="mt-4 text-sm text-neutral-600">這段期間尚無流量資料。</p> : range !== "today" && <>
            <h3 className="mt-4 text-base font-bold">每日瀏覽次數</h3>
            <div aria-hidden="true" className="mt-3 grid h-24 items-end gap-1 border-b border-orange-100"
              style={{ gridTemplateColumns: `repeat(${report.days.length}, minmax(0, 1fr))` }}>
              {report.days.map(({ day, views }) => <div key={day} title={`${day}：${views} 次`} className="mx-auto w-full max-w-10 rounded-t-sm bg-temple-red"
                style={{ height: `${views / maxViews * 100}%` }} />)}
            </div>
            <div className="mt-1 flex justify-between text-xs text-neutral-600"><span>{report.start.slice(5)}</span><span>{report.today.slice(5)}</span></div>
            <details className="mt-3 text-sm">
              <summary className="w-fit cursor-pointer font-semibold">每日數字</summary>
              <table className="mt-2 w-full text-left tabular-nums">
                <thead><tr><th scope="col">日期</th><th scope="col" className="text-right">訪客數</th><th scope="col" className="text-right">瀏覽次數</th></tr></thead>
                <tbody className="divide-y divide-orange-100">
                  {report.days.map(day => <tr key={day.day}>
                    <th scope="row" className="py-1.5 font-normal">{day.day}</th><td className="text-right">{number.format(day.visitors)}</td><td className="text-right">{number.format(day.views)}</td>
                  </tr>)}
                </tbody>
              </table>
            </details>
          </>}
        </> : <p className="mt-4 text-sm text-red-700" role="alert">暫時無法載入流量統計，請稍後再試。</p>}
      </section>
      {report && <div className="grid gap-4 md:grid-cols-2">
        <Ranking title="熱門頁面" unit="瀏覽次數" entries={report.pages} />
        <Ranking title="流量來源" unit="入口次數" entries={report.sources} />
      </div>}
    </main>
  );
}
