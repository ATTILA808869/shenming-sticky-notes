"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { TaiziTip } from "@/components/TaiziTip";
import { bankInfo, formatTwd, isLast5, printLineId, printLineUrl } from "@/lib/print-shop";

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  const area = document.createElement("textarea");
  area.value = text;
  document.body.append(area);
  area.select();
  let done = false;
  try { done = document.execCommand("copy"); } catch { /* the user can still select the text */ }
  area.parentNode?.removeChild(area);
  return done;
}

export function PrintPayment({ token, orderNo, total, savedLast5 }: { token: string; orderNo: string; total: number; savedLast5: string }) {
  const [open, setOpen] = useState(Boolean(savedLast5));
  const [last5, setLast5] = useState(savedLast5);
  const [saved, setSaved] = useState(savedLast5);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function send() {
    if (!isLast5(last5)) { setMsg("請輸入 5 位數字的帳戶後五碼。"); return; }
    setSaving(true); setMsg("");
    try {
      const res = await fetch(`/api/print/orders/${token}/report`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ last5 }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(data.error ?? "沒有送出，請再試一次。");
      else setSaved(last5);
    } catch {
      setMsg("網路中斷，請再試一次。");
    }
    setSaving(false);
  }

  if (!open) return <section className="print-step">
    <button type="button" className="btn-primary print-submit" onClick={() => setOpen(true)}>確認付款</button>
  </section>;

  return <section className="print-step print-pay">
    <h2>匯款資訊</h2>
    <TaiziTip>轉好帳後填你帳戶的後五碼，按「通知店家」，我們這邊馬上就會收到！</TaiziTip>
    <dl className="print-dl">
      <dt>銀行</dt><dd>{bankInfo.bank}（代號 {bankInfo.bankCode}）{bankInfo.branch}</dd>
      <dt>帳號</dt><dd><span className="font-bold tabular-nums">{bankInfo.account}</span>{" "}
        <button type="button" className="btn-secondary print-mini" onClick={async () => setMsg(await copyText(bankInfo.account) ? "已複製帳號。" : "請手動選取帳號。")}>複製帳號</button></dd>
      <dt>戶名</dt><dd>{bankInfo.holder}</dd>
      <dt>轉帳金額</dt><dd className="print-total">{formatTwd(total)}</dd>
    </dl>

    <h3>轉帳完成後</h3>
    <label className="grid gap-1 text-sm font-semibold" htmlFor="last5">你匯款帳戶的後五碼</label>
    <div className="flex flex-wrap items-center gap-2">
      <input id="last5" className="input print-last5" inputMode="numeric" maxLength={5} autoComplete="off" placeholder="12345"
        value={last5} onChange={e => setLast5(e.target.value.replace(/\D/g, "").slice(0, 5))} />
      <button type="button" className="btn-primary" disabled={saving || last5.length !== 5 || last5 === saved} onClick={send}>
        {saving ? "送出中…" : saved ? "更新後五碼" : "已完成轉帳，通知店家"}
      </button>
    </div>
    {saved && <p className="print-done" role="status"><CheckCircle2 size={20} aria-hidden="true" />
      已通知店家：訂單 {orderNo}，後五碼 {saved}。我們核對入帳後就會開始印製。</p>}
    {msg && <p role="status" className="print-hint">{msg}</p>}
    <p className="print-hint">有問題可以聯絡<a href={printLineUrl} target="_blank" rel="noopener noreferrer" className="underline">官方 LINE（{printLineId}）</a>。</p>
  </section>;
}
