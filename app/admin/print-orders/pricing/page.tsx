import Link from "next/link";
import { getPrintPricing } from "@/lib/print-orders";
import { printQuantities, printSides, shippingLabels, shippingMethods, type PrintMaterial } from "@/lib/print-shop";
import { requireSiteAdmin } from "@/lib/site-admin";
import { AdminHeader } from "../../AdminHeader";
import { SaveButton } from "../../SaveButton";
import { SaveNotice } from "../../SaveNotice";
import { savePrintPricing } from "../actions";

export const metadata = { title: "名片價格與品項", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const messages: Record<string, [string, boolean]> = {
  saved: ["已儲存，下單頁馬上套用新價格。", true],
  "bad-price": ["價格要填正整數（運費可以填 0），沒有儲存。", false],
  empty: ["至少要留一個品項，沒有儲存。", false],
  "no-shipping": ["宅配和 7-11 交貨便至少要開一種，沒有儲存。", false],
  error: ["沒有儲存成功，請再試一次。", false]
};

const blank: PrintMaterial = { code: "", name: "", enabled: true, prices: { 1: { 200: null, 300: null, 500: null }, 2: { 200: null, 300: null, 500: null } } };

export default async function PrintPricingPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireSiteAdmin("print-orders");
  const { saved } = await searchParams;
  const pricing = await getPrintPricing();
  const rows = [...pricing.materials, blank, blank];
  const notice = saved && Object.hasOwn(messages, saved) ? messages[saved] : null;
  const cell = "border-b border-orange-100 px-2 py-2 align-middle";

  return (
    <main className="container grid gap-6 py-8">
      <AdminHeader section="print-orders" />
      <nav className="flex flex-wrap gap-2" aria-label="名片訂單">
        <Link href="/admin/print-orders" className="btn-secondary">訂單</Link>
        <Link href="/admin/print-orders/pricing" className="btn-primary" aria-current="page">價格與品項</Link>
      </nav>
      <form action={savePrintPricing} className="grid gap-6">
        <input type="hidden" name="rows" value={rows.length} />
        <section className="temple-card grid gap-3 p-4 sm:p-6">
          <h2 className="text-2xl font-black">品項與價格</h2>
          <p className="text-sm text-neutral-600">價格是整筆的金額（新台幣），空白代表不提供這個組合。取消「上架」就不會出現在下單頁。最下面兩列空白可以新增品項，填名稱和價格就好。已經成立的訂單不會因為改價格而變動。</p>
          {notice && <SaveNotice key={saved} message={notice[0]} ok={notice[1]} />}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="text-neutral-600">
                <tr>
                  <th className="px-2 py-1" rowSpan={2}>上架</th>
                  <th className="px-2 py-1" rowSpan={2}>品項名稱</th>
                  <th className="px-2 py-1" rowSpan={2}>小字說明</th>
                  <th className="px-2 py-1 text-center" colSpan={3}>單面</th>
                  <th className="px-2 py-1 text-center" colSpan={3}>雙面</th>
                  <th className="px-2 py-1" rowSpan={2}>刪除</th>
                </tr>
                <tr>{printSides.flatMap(s => printQuantities.map(q => <th key={`${s}-${q}`} className="px-2 py-1 text-center font-normal">{q} 張</th>))}</tr>
              </thead>
              <tbody>
                {rows.map((m, i) => {
                  const isNew = i >= pricing.materials.length;
                  return <tr key={i} className={isNew ? "bg-orange-50/50" : undefined}>
                    <td className={cell}>
                      <input type="hidden" name={`m.${i}.code`} value={m.code} />
                      <input type="checkbox" name={`m.${i}.enabled`} defaultChecked={m.enabled} aria-label={`${m.name || "新品項"} 上架`} className="h-5 w-5" />
                    </td>
                    <td className={cell}><input className="input min-w-32" name={`m.${i}.name`} defaultValue={m.name} placeholder={isNew ? "新增品項名稱" : ""} maxLength={40} aria-label="品項名稱" /></td>
                    <td className={cell}><input className="input min-w-28" name={`m.${i}.note`} defaultValue={m.note ?? ""} maxLength={40} aria-label={`${m.name || "新品項"} 說明`} /></td>
                    {printSides.flatMap(s => printQuantities.map(q =>
                      <td key={`${s}-${q}`} className={cell}>
                        <input className="input w-20 text-right tabular-nums" name={`m.${i}.p${s}.${q}`} defaultValue={m.prices[s][q] ?? ""} inputMode="numeric" pattern="[0-9]*"
                          aria-label={`${m.name || "新品項"} ${s === 2 ? "雙面" : "單面"} ${q} 張`} />
                      </td>))}
                    <td className={cell}>{!isNew && <input type="checkbox" name={`m.${i}.remove`} aria-label={`刪除 ${m.name}`} className="h-5 w-5" />}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </section>
        <section className="temple-card grid gap-3 p-4 sm:p-6">
          <h2 className="text-2xl font-black">取件方式與運費</h2>
          <div className="flex flex-wrap gap-6">
            {shippingMethods.map(k => <fieldset key={k} className="grid gap-2">
              <legend className="font-bold">{shippingLabels[k]}</legend>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`ship.${k}.enabled`} defaultChecked={pricing.shipping[k].enabled} className="h-5 w-5" />提供{shippingLabels[k]}</label>
              <label className="grid gap-1 text-sm font-semibold">運費（NT$）
                <input className="input w-28 text-right" name={`ship.${k}.fee`} defaultValue={pricing.shipping[k].fee} inputMode="numeric" pattern="[0-9]*" />
              </label>
            </fieldset>)}
          </div>
        </section>
        <div><SaveButton>儲存價格與品項</SaveButton></div>
      </form>
    </main>
  );
}
