"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PrintCardGuide, PrintGuideLegend } from "@/components/PrintCardGuide";
import { PrintHelp, PrintSizeHelp } from "@/components/PrintHelp";
import { TaiziIntro, TaiziTip } from "@/components/TaiziTip";
import { PrintMaterialShowcase } from "@/components/PrintMaterialShowcase";
import { activeMaterials, activeShipping, bleedLabels, checkCardImage, guessBleed, type BleedMode, formatTwd, printPrice, printQuantities, printSides, shippingLabels, type PrintPricing, type PrintQty, type PrintSides, type ShippingMethod } from "@/lib/print-shop";

type Side = "FRONT" | "BACK";
type Upload = { state: "idle" } | { state: "busy"; preview: string } | { state: "done"; id: string; preview: string; name: string; warning?: string; width: number; height: number; bleed: BleedMode; crop: boolean } | { state: "error"; error: string; preview?: string };

const sideName: Record<Side, string> = { FRONT: "正面", BACK: "背面" };

function readSize(url: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("讀不到這張圖片"));
    img.src = url;
  });
}

function Choice({ name, checked, onChange, disabled, children }: { name: string; checked: boolean; onChange: () => void; disabled?: boolean; children: React.ReactNode }) {
  return <label className={"print-choice" + (checked ? " is-on" : "") + (disabled ? " is-off" : "")}>
    <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className="sr-only" />{children}
  </label>;
}

const lowest = (m: PrintPricing["materials"][number]) => Math.min(...printSides.flatMap(s => printQuantities.map(q => m.prices[s][q] ?? Infinity)));

export function PrintOrderForm({ pricing }: { pricing: PrintPricing }) {
  const router = useRouter();
  const materials = activeMaterials(pricing);
  const ships = activeShipping(pricing);
  const [choice, setChoice] = useState<{ material: string; sides: PrintSides; qty: PrintQty }>(() => {
    const m = materials[0];
    const sides = printSides.slice().reverse().find(s => printQuantities.some(q => m?.prices[s][q])) ?? 2;
    return { material: m?.code ?? "", sides, qty: printQuantities.find(q => m?.prices[sides][q]) ?? 200 };
  });
  const { material, sides, qty } = choice;
  const [shipping, setShipping] = useState<ShippingMethod>(ships[0] ?? "DELIVERY");
  const current = materials.find(m => m.code === material);
  /** Keeps a valid combination when the customer changes one part of it. */
  function pick(next: Partial<typeof choice>) {
    const c = { ...choice, ...next };
    const m = materials.find(x => x.code === c.material);
    if (!m) return;
    if (!printQuantities.some(q => m.prices[c.sides][q])) c.sides = printSides.find(s => printQuantities.some(q => m.prices[s][q])) ?? c.sides;
    if (!m.prices[c.sides][c.qty]) c.qty = printQuantities.find(q => m.prices[c.sides][q]) ?? c.qty;
    setChoice(c);
  }
  const [files, setFiles] = useState<Record<Side, Upload>>({ FRONT: { state: "idle" }, BACK: { state: "idle" } });
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", invoiceTitle: "", taxId: "", note: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const price = printPrice(pricing, material, sides, qty, shipping);
  const need: Side[] = sides === 2 ? ["FRONT", "BACK"] : ["FRONT"];
  const ready = need.every(s => files[s].state === "done");
  const busy = need.some(s => files[s].state === "busy");

  async function upload(side: Side, file: File | undefined) {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    const set = (u: Upload) => setFiles(f => ({ ...f, [side]: u }));
    if (!["image/png", "image/jpeg"].includes(file.type)) return set({ state: "error", error: "只能上傳 PNG 或 JPG 圖檔。" });
    if (file.size > 4 * 1024 * 1024) return set({ state: "error", error: "圖檔超過 4 MB，請壓縮後再上傳。", preview });
    let size: { width: number; height: number };
    try {
      size = await readSize(preview);
      const check = checkCardImage(size.width, size.height);
      if (!check.ok) return set({ state: "error", error: check.error, preview });
    } catch {
      return set({ state: "error", error: "讀不到這張圖片，請換一張 PNG 或 JPG。" });
    }
    set({ state: "busy", preview });
    const body = new FormData();
    body.append("side", side);
    body.append("file", file);
    try {
      const res = await fetch("/api/print/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({ error: "上傳失敗，請再試一次。" }));
      if (!res.ok) return set({ state: "error", error: data.error, preview });
      set({ state: "done", id: data.id, preview, name: file.name, warning: data.warning, ...size, crop: Boolean(data.cropped), bleed: data.cropped ? "INCLUDED" : guessBleed(size.width, size.height) });
    } catch {
      set({ state: "error", error: "網路中斷，請再上傳一次。", preview });
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!price) return setError("請重新選擇材質、面數與數量。");
    if (!ready) return setError(sides === 2 ? "請先上傳正面和背面圖檔。" : "請先上傳正面圖檔。");
    setSending(true);
    const id = (s: Side) => { const f = files[s]; return f.state === "done" ? f.id : undefined; };
    const bleedOf = (s: Side) => { const f = files[s]; return f.state === "done" ? f.bleed : undefined; };
    try {
      const res = await fetch("/api/print/orders", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ materialCode: material, sides, quantity: qty, shippingMethod: shipping,
          frontFileId: id("FRONT"), backFileId: sides === 2 ? id("BACK") : undefined,
          frontBleed: bleedOf("FRONT"), backBleed: sides === 2 ? bleedOf("BACK") : undefined, ...form })
      });
      const data = await res.json().catch(() => ({ error: "訂單沒有建立成功，請再試一次。" }));
      if (!res.ok) { setError(data.error); setSending(false); return; }
      router.push("/print/order/" + data.token);
    } catch {
      setError("網路中斷，訂單沒有送出，請再試一次。");
      setSending(false);
    }
  }

  const field = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="grid gap-1 text-sm font-semibold">{label}
      <input className="input" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} {...props} />
    </label>;

  return <form onSubmit={submit} className="print-form" noValidate>
    <TaiziIntro steps={["選材質、單雙面和數量", "上傳名片圖，看文字有沒有在藍框裡", "填收件資料、送出訂單", "轉帳後填後五碼，按「通知店家」"]} />
    <PrintHelp materials={materials} />
    <section className="print-step">
      <h2><span>1</span>選材質</h2>
      <TaiziTip side="right">不知道選哪種紙？選<b>「雙面霧卡」</b>最不會出錯！每種紙的差別，可以點上面的「第一次訂名片？看這裡」。</TaiziTip>
      <div className="print-choices">
        {materials.map(m => <Choice key={m.code} name="material" checked={material === m.code} onChange={() => pick({ material: m.code })}>
          <b>{m.name}</b>{m.note && <small>{m.note}</small>}<small>{formatTwd(lowest(m))} 起</small>
        </Choice>)}
      </div>
      <div className="print-mat-row">
        <div className="print-mat-options">
        <h3>印刷面</h3>
        <div className="print-choices print-choices-row">
          {printSides.map(s => <Choice key={s} name="sides" checked={sides === s} onChange={() => pick({ sides: s })}
            disabled={!printQuantities.some(q => current?.prices[s][q])}>
            <b>{s === 2 ? "雙面" : "單面"}</b><small>{s === 2 ? "正反面都印" : "只印正面"}</small>
          </Choice>)}
        </div>
        <h3>數量</h3>
        <div className="print-choices print-choices-row">
          {printQuantities.map(q => <Choice key={q} name="qty" checked={qty === q} onChange={() => pick({ qty: q })} disabled={!current?.prices[sides][q]}>
            <b>{q} 張</b><small>{current?.prices[sides][q] ? formatTwd(current.prices[sides][q]!) : "不提供"}</small>
          </Choice>)}
        </div>
        </div>
        <PrintMaterialShowcase material={current} />
      </div>
    </section>

    <section className="print-step">
      <h2><span>2</span>上傳名片圖檔</h2>
      <TaiziTip>上傳後看預覽：文字都在<b className="taizi-blue">藍色框框</b>裡面就 OK，<b className="taizi-red">紅線</b>外面會被切掉喔！</TaiziTip>
      <p className="print-hint">PNG 或 JPG，每張 4 MB 以內，尺寸 92×56 mm 或 90×54 mm，直式、橫式都可以。上傳後只要確認<b>文字和重要圖案都在藍框裡面</b>就可以了。我們會依上傳的圖檔直接印刷，請自行確認。</p>
      <PrintGuideLegend />
      <details className="print-help print-help-inline">
        <summary>圖片尺寸不對、不會做？點這裡看怎麼改（附 AI 提示詞）</summary>
        <PrintSizeHelp />
      </details>
      <div className="print-uploads">
        {need.map(side => {
          const f = files[side];
          return <div key={side} className="print-upload">
            <label className="grid gap-2 text-sm font-semibold">{sideName[side]}圖檔
              <input type="file" accept="image/png,image/jpeg" onChange={e => upload(side, e.target.files?.[0])} aria-describedby={`msg-${side}`} />
            </label>
            {f.state === "done" ? <>
              <PrintCardGuide src={f.preview} alt={sideName[side] + "預覽"} width={f.width} height={f.height} bleed={f.bleed} crop={f.crop} check />
              {!f.crop && <><div className="print-bleed" role="radiogroup" aria-label={sideName[side] + "圖檔尺寸"}>
                {(["INCLUDED", "TRIM"] as BleedMode[]).map(m => <label key={m}>
                  <input type="radio" name={"bleed-" + side} checked={f.bleed === m} onChange={() => setFiles(x => ({ ...x, [side]: { ...f, bleed: m } }))} />{bleedLabels[m]}
                </label>)}
              </div>
              <p className="print-bleed-note">系統已依圖片比例自動判斷，通常不用改。</p>
              {f.bleed === "TRIM" && <p className="print-warn">圖剛好是名片大小時，裁切可能有一點點誤差，邊緣可能露出細細的白邊。背景是滿版顏色的話，建議做成 92×56 mm（四邊各多留 1 mm 背景）。</p>}</>}
            </> : "preview" in f && f.preview ? <>
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file */}
              <img src={f.preview} alt={sideName[side] + "預覽"} className="print-preview" />
            </> : null}
            <p id={`msg-${side}`} role="status" className={f.state === "error" ? "print-error" : f.state === "done" && f.crop ? "print-fit print-fit-edge" : f.state === "done" && f.warning ? "print-warn" : "print-ok"}>
              {f.state === "busy" ? "上傳中…" : f.state === "error" ? f.error : f.state === "done" ? (f.warning ?? "上傳完成") : ""}
            </p>
          </div>;
        })}
      </div>
    </section>

    <section className="print-step">
      <h2><span>3</span>收件資料</h2>
      <TaiziTip side="right">電話要填對喔！之後在「查詢訂單」輸入這支電話，就能看到名片做到哪一步了。</TaiziTip>
      <div className="print-choices print-choices-row">
        {ships.map(k => <Choice key={k} name="shipping" checked={shipping === k} onChange={() => setShipping(k)}>
          <b>{shippingLabels[k]}</b><small>{pricing.shipping[k].fee ? "運費 " + formatTwd(pricing.shipping[k].fee) : "免運費"}</small>
        </Choice>)}
      </div>
      <div className="print-fields">
        {field("name", "收件人姓名", { autoComplete: "name", required: true })}
        {field("phone", "收件人電話", { type: "tel", autoComplete: "tel", required: true })}
        {field("email", shipping === "PICKUP" ? "收件人 Email" : "Email（選填）", { type: "email", autoComplete: "email", required: shipping === "PICKUP" })}
        {shipping === "DELIVERY"
          ? field("address", "收件地址", { autoComplete: "street-address", required: true })
          : field("address", "指定 7-11 門市（店名或店號）", { required: true, placeholder: "例：彰化中正門市 123456" })}
        {field("invoiceTitle", "發票抬頭（選填）")}
        {field("taxId", "統一編號（選填）", { inputMode: "numeric", maxLength: 8 })}
        <label className="grid gap-1 text-sm font-semibold">備註（選填）
          <textarea className="input min-h-20" maxLength={500} value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
        </label>
      </div>
    </section>

    <section className="print-summary" aria-live="polite">
      <dl>
        <dt>規格</dt><dd>{current?.name ?? "—"}・{sides === 2 ? "雙面" : "單面"}・{qty} 張</dd>
        <dt>印刷費</dt><dd>{price ? formatTwd(price.price) : "—"}</dd>
        <dt>運費</dt><dd>{price ? formatTwd(price.shippingFee) : "—"}</dd>
        <dt>總額</dt><dd className="print-total">{price ? formatTwd(price.total) : "—"}</dd>
      </dl>
      {error && <p className="print-error" role="alert">{error}</p>}
      <button className="btn-primary print-submit" disabled={sending || busy || !price}>{sending ? "送出中…" : "送出訂單"}</button>
      <p className="print-hint">送出後會顯示匯款資訊。我們確認收款後才開始印製。</p>
    </section>
  </form>;
}
