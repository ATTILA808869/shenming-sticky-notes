"use client";

import Link from "next/link";
import { useState } from "react";
import { TaiziTip } from "@/components/TaiziTip";
import { printLineId, printLineUrl } from "@/lib/print-shop";

interface FoundOrder { orderNo: string; token: string; status: string; statusLabel: string; spec: string; shipping: string; total: string; reported: boolean; createdAt: string }

const hint: Record<string, string> = {
  AWAITING_PAYMENT: "還沒收到付款回報，轉帳後請到訂單頁填後五碼。",
  REPORTED: "已收到你的付款回報，我們核對入帳中。",
  PAID: "已確認收款，即將送印。",
  PRINTING: "名片印製中。",
  SHIPPED: "已出貨，請留意物流或取件通知。",
  CANCELLED: "這筆訂單已取消。"
};

const dateText = (iso: string) => new Date(iso).toLocaleString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });

export function PrintOrderLookup() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<FoundOrder[] | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/print/lookup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setOrders(null); setError(data.error ?? "查詢失敗，請稍後再試。"); return; }
      setOrders(data.orders);
    } catch {
      setError("連線失敗，請稍後再試。");
    } finally { setBusy(false); }
  }

  return <>
    <form className="print-step print-lookup" onSubmit={search}>
      <TaiziTip>輸入下單時填的電話，就能看到你的名片做到哪一步了！</TaiziTip>
      <label htmlFor="lookup-phone" className="font-bold">下單時填的電話</label>
      <div className="print-lookup-row">
        <input id="lookup-phone" className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="0912345678"
          value={phone} onChange={e => setPhone(e.target.value)} maxLength={30} required />
        <button type="submit" className="btn-primary" disabled={busy || phone.replace(/\D/g, "").length < 8}>{busy ? "查詢中…" : "查詢訂單"}</button>
      </div>
      {error && <p className="print-error">{error}</p>}
    </form>
    {orders && (orders.length === 0
      ? <p className="print-step">查不到這支電話的訂單。請確認是下單時填的收件人電話，或聯絡<a href={printLineUrl} target="_blank" rel="noreferrer" className="underline">官方 LINE（{printLineId}）</a>。</p>
      : <section className="print-lookup-list" aria-label="查詢結果">
        {orders.map(o => <article key={o.orderNo} className="print-step">
          <div className="print-lookup-head">
            <span className="font-bold">{o.orderNo}</span>
            <span className={`print-badge print-badge-${o.status}`}>{o.statusLabel}</span>
          </div>
          <dl className="print-dl">
            <dt>下單時間</dt><dd>{dateText(o.createdAt)}</dd>
            <dt>規格</dt><dd>{o.spec}</dd>
            <dt>交貨方式</dt><dd>{o.shipping}</dd>
            <dt>金額</dt><dd>{o.total}</dd>
          </dl>
          <p className="print-lookup-hint">{hint[o.status] ?? ""}</p>
          {o.status === "AWAITING_PAYMENT" && <Link href={`/print/order/${o.token}`} className="btn-primary print-mini">前往付款</Link>}
          {o.status === "REPORTED" && <Link href={`/print/order/${o.token}`} className="btn-secondary print-mini">查看訂單</Link>}
        </article>)}
      </section>)}
  </>;
}
