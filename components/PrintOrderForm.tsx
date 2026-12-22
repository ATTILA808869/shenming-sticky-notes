"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { checkCardImage, formatTwd, printMaterials, printPrice, printQuantities, shippingOptions, type PrintQty, type PrintSides, type ShippingMethod } from "@/lib/print-shop";

type Side = "FRONT" | "BACK";
type Upload = { state: "idle" } | { state: "busy"; preview: string } | { state: "done"; id: string; preview: string; name: string; warning?: string } | { state: "error"; error: string; preview?: string };

const sideName: Record<Side, string> = { FRONT: "正面", BACK: "背面" };

function readSize(url: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("讀不到這張圖片"));
    img.src = url;
  });
}

function Choice({ name, checked, onChange, children }: { name: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return <label className={"print-choice" + (checked ? " is-on" : "")}>
    <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />{children}
  </label>;
}

export function PrintOrderForm() {
  const router = useRouter();
  const [material, setMaterial] = useState(printMaterials[0].code);
  const [sides, setSides] = useState<PrintSides>(2);
  const [qty, setQty] = useState<PrintQty>(200);
  const [shipping, setShipping] = useState<ShippingMethod>("DELIVERY");
  const [files, setFiles] = useState<Record<Side, Upload>>({ FRONT: { state: "idle" }, BACK: { state: "idle" } });
  const [form, setForm] = useState({ name: "", phone: "", address: "", invoiceTitle: "", taxId: "", note: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const price = printPrice(material, sides, qty, shipping)!;
  const need: Side[] = sides === 2 ? ["FRONT", "BACK"] : ["FRONT"];
  const ready = need.every(s => files[s].state === "done");
  const busy = need.some(s => files[s].state === "busy");

  async function upload(side: Side, file: File | undefined) {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    const set = (u: Upload) => setFiles(f => ({ ...f, [side]: u }));
    if (!["image/png", "image/jpeg"].includes(file.type)) return set({ state: "error", error: "只能上傳 PNG 或 JPG 圖檔。" });
    if (file.size > 4 * 1024 * 1024) return set({ state: "error", error: "圖檔超過 4 MB，請壓縮後再上傳。", preview });
    try {
      const check = checkCardImage(...Object.values(await readSize(preview)) as [number, number]);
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
      set({ state: "done", id: data.id, preview, name: file.name, warning: data.warning });
    } catch {
      set({ state: "error", error: "網路中斷，請再上傳一次。", preview });
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!ready) return setError(sides === 2 ? "請先上傳正面和背面圖檔。" : "請先上傳正面圖檔。");
    setSending(true);
    const id = (s: Side) => { const f = files[s]; return f.state === "done" ? f.id : undefined; };
    try {
      const res = await fetch("/api/print/orders", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ materialCode: material, sides, quantity: qty, shippingMethod: shipping,
          frontFileId: id("FRONT"), backFileId: sides === 2 ? id("BACK") : undefined, ...form })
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
    <section className="print-step">
      <h2><span>1</span>選材質</h2>
      <div className="print-choices">
        {printMaterials.map(m => <Choice key={m.code} name="material" checked={material === m.code} onChange={() => setMaterial(m.code)}>
          <b>{m.name}</b>{m.note && <small>{m.note}</small>}<small>{formatTwd(m.prices[sides][200])} 起</small>
        </Choice>)}
      </div>
      <h3>印刷面</h3>
      <div className="print-choices print-choices-row">
        <Choice name="sides" checked={sides === 1} onChange={() => setSides(1)}><b>單面</b><small>只印正面</small></Choice>
        <Choice name="sides" checked={sides === 2} onChange={() => setSides(2)}><b>雙面</b><small>正反面都印</small></Choice>
      </div>
      <h3>數量</h3>
      <div className="print-choices print-choices-row">
        {printQuantities.map(q => <Choice key={q} name="qty" checked={qty === q} onChange={() => setQty(q)}>
          <b>{q} 張</b><small>{formatTwd(printPrice(material, sides, q, shipping)!.price)}</small>
        </Choice>)}
      </div>
    </section>

    <section className="print-step">
      <h2><span>2</span>上傳名片圖檔</h2>
      <p className="print-hint">PNG 或 JPG，每張 4 MB 以內。尺寸 92×56 mm（含出血）或 90×54 mm，直式、橫式都可以。文字請離裁切線 3 mm 以上。</p>
      <div className="print-uploads">
        {need.map(side => {
          const f = files[side];
          return <div key={side} className="print-upload">
            <label className="grid gap-2 text-sm font-semibold">{sideName[side]}圖檔
              <input type="file" accept="image/png,image/jpeg" onChange={e => upload(side, e.target.files?.[0])} aria-describedby={`msg-${side}`} />
            </label>
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file */}
            {"preview" in f && f.preview && <img src={f.preview} alt={sideName[side] + "預覽"} className="print-preview" />}
            <p id={`msg-${side}`} role="status" className={f.state === "error" ? "print-error" : f.state === "done" && f.warning ? "print-warn" : "print-ok"}>
              {f.state === "busy" ? "上傳中…" : f.state === "error" ? f.error : f.state === "done" ? (f.warning ?? "上傳完成") : ""}
            </p>
          </div>;
        })}
      </div>
    </section>

    <section className="print-step">
      <h2><span>3</span>收件資料</h2>
      <div className="print-choices print-choices-row">
        {(Object.keys(shippingOptions) as ShippingMethod[]).map(k => <Choice key={k} name="shipping" checked={shipping === k} onChange={() => setShipping(k)}>
          <b>{shippingOptions[k].label}</b><small>{shippingOptions[k].fee ? "運費 " + formatTwd(shippingOptions[k].fee) : "免運費"}</small>
        </Choice>)}
      </div>
      <div className="print-fields">
        {field("name", "姓名", { autoComplete: "name", required: true })}
        {field("phone", "電話", { type: "tel", autoComplete: "tel", required: true })}
        {shipping === "DELIVERY" && field("address", "收件地址", { autoComplete: "street-address", required: true })}
        {field("invoiceTitle", "發票抬頭（選填）")}
        {field("taxId", "統一編號（選填）", { inputMode: "numeric", maxLength: 8 })}
        <label className="grid gap-1 text-sm font-semibold">備註（選填）
          <textarea className="input min-h-20" maxLength={500} value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
        </label>
      </div>
    </section>

    <section className="print-summary" aria-live="polite">
      <dl>
        <dt>規格</dt><dd>{price.material.name}・{sides === 2 ? "雙面" : "單面"}・{qty} 張</dd>
        <dt>印刷費</dt><dd>{formatTwd(price.price)}</dd>
        <dt>運費</dt><dd>{formatTwd(price.shippingFee)}</dd>
        <dt>總額</dt><dd className="print-total">{formatTwd(price.total)}</dd>
      </dl>
      {error && <p className="print-error" role="alert">{error}</p>}
      <button className="btn-primary print-submit" disabled={sending || busy}>{sending ? "送出中…" : "送出訂單"}</button>
      <p className="print-hint">送出後會顯示匯款資訊。我們確認收款後才開始印製。</p>
    </section>
  </form>;
}
