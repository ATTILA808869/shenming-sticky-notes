"use client";

import { useState } from "react";
import { bankInfo, formatTwd, isLast5, lineMessageUrl, paymentNotice, printLineId, printLineUrl } from "@/lib/print-shop";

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

export function PrintPayment({ token, orderNo, name, total, savedLast5 }: { token: string; orderNo: string; name: string; total: number; savedLast5: string }) {
  const [open, setOpen] = useState(Boolean(savedLast5));
  const [last5, setLast5] = useState(savedLast5);
  const [saved, setSaved] = useState(savedLast5);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const notice = saved ? paymentNotice({ orderNo, name, total, last5: saved }) : "";

  async function save() {
    if (!isLast5(last5)) { setMsg("請輸入 5 位數字的帳戶後五碼。"); return; }
    setSaving(true); setMsg("");
    try {
      const res = await fetch(`/api/print/orders/${token}/report`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ last5 }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(data.error ?? "沒有存到後五碼，請再試一次。");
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
      <button type="button" className="btn-primary" disabled={saving || last5.length !== 5} onClick={save}>{saving ? "儲存中…" : "產生付款通知"}</button>
    </div>

    {saved && <>
      <label className="mt-4 grid gap-1 text-sm font-semibold" htmlFor="notice">已付款通知</label>
      <textarea id="notice" className="input print-notice" readOnly value={notice} onFocus={e => e.target.select()} />
      <div className="flex flex-wrap gap-2">
        <a className="print-line" href={lineMessageUrl(notice)} target="_blank" rel="noopener noreferrer">傳送付款通知到官方 LINE</a>
        <button type="button" className="btn-secondary" onClick={async () => setMsg(await copyText(notice) ? "已複製，可以貼到官方 LINE 對話。" : "請手動選取上方文字複製。")}>複製文字</button>
      </div>
      <p className="print-hint">按下綠色按鈕會打開官方 LINE 對話，訊息已經幫你填好，只要按「傳送」。打不開的話，請按「複製文字」，再<a href={printLineUrl} target="_blank" rel="noopener noreferrer" className="underline">加入官方 LINE（{printLineId}）</a>貼上傳送。我們核對入帳後就會開始印製。</p>
    </>}
    <p role="status" className="print-hint">{msg}</p>
  </section>;
}
