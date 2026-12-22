import Link from "next/link";
import { ChevronRight, Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PrintCardGuide, PrintGuideLegend } from "@/components/PrintCardGuide";
import { bleedLabels, guessBleed, isBleedMode, formatTwd, isPrintStatus, printStatuses, shippingLabels, type PrintStatus, type ShippingMethod } from "@/lib/print-shop";
import { requireSiteAdmin } from "@/lib/site-admin";
import { AdminHeader } from "../AdminHeader";
import { ConfirmDeleteButton } from "../ConfirmDeleteButton";
import { SaveButton } from "../SaveButton";
import { SaveNotice } from "../SaveNotice";
import { deletePrintOrder, setPrintOrderStatus } from "./actions";

export const metadata = { title: "名片訂單", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const sideName: Record<string, string> = { FRONT: "正面", BACK: "背面" };
const messages: Record<string, [string, boolean]> = {
  status: ["已更新訂單狀態。", true], deleted: ["已刪除訂單與圖檔。", true],
  bad: ["狀態不正確，請重新選擇。", false], error: ["沒有更新成功，請再試一次。", false]
};
const time = new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const chip: Record<PrintStatus, string> = {
  AWAITING_PAYMENT: "bg-neutral-100 text-neutral-700", REPORTED: "bg-amber-100 text-amber-900", PAID: "bg-emerald-100 text-emerald-900",
  PRINTING: "bg-sky-100 text-sky-900", SHIPPED: "bg-violet-100 text-violet-900", CANCELLED: "bg-red-100 text-red-800"
};

export default async function PrintOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; saved?: string; open?: string }> }) {
  await requireSiteAdmin("print-orders");
  const { status, saved, open } = await searchParams;
  const filter = isPrintStatus(status) ? status : undefined;
  const [orders, counts] = await Promise.all([
    prisma.printOrder.findMany({
      where: filter ? { status: filter } : {}, orderBy: { createdAt: "desc" }, take: 100,
      include: { files: { select: { id: true, side: true, fileName: true, width: true, height: true, bleed: true }, orderBy: { side: "desc" } } }
    }).catch(() => null),
    prisma.printOrder.groupBy({ by: ["status"], _count: true }).catch(() => [])
  ]);
  const count = (s: string) => counts.find(c => c.status === s)?._count ?? 0;
  const notice = saved && Object.hasOwn(messages, saved) ? messages[saved] : null;

  return (
    <main className="container grid gap-6 py-8">
      <AdminHeader section="print-orders" />
      <nav className="flex flex-wrap gap-2" aria-label="名片訂單">
        <Link href="/admin/print-orders" className="btn-primary" aria-current="page">訂單</Link>
        <Link href="/admin/print-orders/pricing" className="btn-secondary">價格與品項</Link>
      </nav>
      <section className="grid gap-3">
        <h2 className="text-2xl font-black">名片訂單</h2>
        <p className="text-sm text-neutral-600">客人在 <Link href="/print" className="underline">/print</Link> 下單。點開訂單可以下載客人上傳的原始圖檔（正反面），核對後五碼後把狀態改成「已確認收款」。</p>
        {notice && <SaveNotice key={saved} message={notice[0]} ok={notice[1]} />}
        <nav className="flex flex-wrap gap-2" aria-label="依狀態篩選">
          <Link href="/admin/print-orders" className={!filter ? "btn-primary" : "btn-secondary"}>全部</Link>
          {(Object.keys(printStatuses) as PrintStatus[]).map(s =>
            <Link key={s} href={"/admin/print-orders?status=" + s} className={filter === s ? "btn-primary" : "btn-secondary"}>{printStatuses[s]}（{count(s)}）</Link>)}
        </nav>
        {!orders ? <p className="text-red-700">讀不到訂單，請重新整理。</p>
          : !orders.length ? <p className="text-sm text-neutral-600">目前沒有訂單。</p>
          : <div className="grid gap-2">{orders.map(o => {
            const st = isPrintStatus(o.status) ? o.status : "AWAITING_PAYMENT";
            return <details key={o.id} id={"o-" + o.id} open={open === o.id} className="admin-row group scroll-mt-36 rounded-lg border border-orange-100 bg-white">
              <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 [&::-webkit-details-marker]:hidden">
                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-temple-red transition-transform group-open:rotate-90" />
                <span className="font-bold tabular-nums">{o.orderNo}</span>
                <span>{o.name}</span>
                <span className="text-sm text-neutral-600">{o.materialName}・{o.sides === 2 ? "雙面" : "單面"}・{o.quantity} 張</span>
                <span className="font-semibold">{formatTwd(o.total)}</span>
                {o.last5 && <span className="text-sm">後五碼 <b className="tabular-nums">{o.last5}</b></span>}
                <span className={"rounded px-2 py-0.5 text-xs font-semibold " + chip[st]}>{printStatuses[st]}</span>
                <span className="ml-auto text-xs text-neutral-600">{time.format(o.createdAt)}</span>
              </summary>
              <div className="grid gap-4 border-t border-orange-100 p-4 lg:grid-cols-[1fr_1fr]">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-neutral-600">姓名</dt><dd>{o.name}</dd>
                  <dt className="text-neutral-600">電話</dt><dd><a href={"tel:" + o.phone} className="underline">{o.phone}</a></dd>
                  {o.email && <><dt className="text-neutral-600">Email</dt><dd className="break-all"><a href={"mailto:" + o.email} className="underline">{o.email}</a></dd></>}
                  <dt className="text-neutral-600">取件</dt><dd>{shippingLabels[o.shippingMethod as ShippingMethod] ?? o.shippingMethod}{o.address ? "：" + o.address : ""}</dd>
                  <dt className="text-neutral-600">發票</dt><dd>{o.invoiceTitle || o.taxId ? `${o.invoiceTitle ?? ""} ${o.taxId ?? ""}` : "個人"}</dd>
                  <dt className="text-neutral-600">金額</dt><dd>印刷 {formatTwd(o.price)} ＋ 運費 {formatTwd(o.shippingFee)} ＝ <b>{formatTwd(o.total)}</b></dd>
                  <dt className="text-neutral-600">後五碼</dt><dd>{o.last5 ? <><b className="tabular-nums">{o.last5}</b>{o.reportedAt && <span className="text-neutral-600">（{time.format(o.reportedAt)} 回報）</span>}</> : "尚未回報"}</dd>
                  {o.note && <><dt className="text-neutral-600">備註</dt><dd className="whitespace-pre-line">{o.note}</dd></>}
                </dl>
                <div className="grid gap-3">
                  <PrintGuideLegend />
                  <div className="flex flex-wrap gap-3">
                    {o.files.map(f => <figure key={f.id} className="grid gap-1">
                      <a href={`/admin/print-orders/file/${f.id}?view=1`} target="_blank" rel="noopener">
                        <PrintCardGuide src={`/admin/print-orders/file/${f.id}?view=1`} alt={`${o.orderNo} ${sideName[f.side]}`} width={f.width} height={f.height}
                          bleed={isBleedMode(f.bleed) ? f.bleed : guessBleed(f.width, f.height)} className="w-64" />
                      </a>
                      <figcaption className="text-xs text-neutral-600">{sideName[f.side]}・{f.width}×{f.height}・{isBleedMode(f.bleed) ? bleedLabels[f.bleed] : "未選尺寸"}</figcaption>
                      <a href={`/admin/print-orders/file/${f.id}`} download className="btn-secondary w-fit"><Download size={15} aria-hidden="true" />下載{sideName[f.side]}</a>
                    </figure>)}
                  </div>
                  <form action={setPrintOrderStatus} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={o.id} />
                    <label className="grid gap-1 text-sm font-semibold">狀態
                      <select name="status" defaultValue={st} className="input w-auto">
                        {(Object.keys(printStatuses) as PrintStatus[]).map(s => <option key={s} value={s}>{printStatuses[s]}</option>)}
                      </select>
                    </label>
                    <SaveButton>更新狀態</SaveButton>
                    <ConfirmDeleteButton action={deletePrintOrder} name={o.orderNo} label="刪除訂單" description={`確定刪除訂單 ${o.orderNo} 和客人上傳的圖檔？刪除後無法復原。`} />
                  </form>
                </div>
              </div>
            </details>;
          })}</div>}
      </section>
    </main>
  );
}
