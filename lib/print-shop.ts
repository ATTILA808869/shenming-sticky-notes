// 名片線上下單：材質、價格、運費、匯款資訊與付款通知文字。改價格或帳號只要改這個檔案。

export type PrintSides = 1 | 2;
export type PrintQty = 200 | 300 | 500;
export type ShippingMethod = "DELIVERY" | "PICKUP";

/** 一個品項。價格依單面／雙面、200／300／500 張；null 代表不提供這個組合。 */
export interface PrintMaterial {
  code: string;
  name: string;
  note?: string;
  enabled: boolean;
  prices: Record<PrintSides, Record<PrintQty, number | null>>;
}
export interface PrintPricing {
  materials: PrintMaterial[];
  shipping: Record<ShippingMethod, { label: string; fee: number; enabled: boolean }>;
}

export const printQuantities: PrintQty[] = [200, 300, 500];
export const printSides: PrintSides[] = [1, 2];
export const shippingMethods: ShippingMethod[] = ["DELIVERY", "PICKUP"];
export const shippingLabels: Record<ShippingMethod, string> = { DELIVERY: "宅配", PICKUP: "7-11 超商交貨便" };

const p = (s200: number, s300: number, s500: number, d200: number, d300: number, d500: number) =>
  ({ 1: { 200: s200, 300: s300, 500: s500 }, 2: { 200: d200, 300: d300, 500: d500 } }) as PrintMaterial["prices"];

/** 後台還沒設定時用的價格，取自溱鋐交接包的名片價目表。後台存過一次後就以後台為準。 */
export const defaultPricing: PrintPricing = {
  materials: [
    { code: "BC02", name: "雙面霧卡", note: "最常用", enabled: true, prices: p(290, 360, 480, 330, 420, 560) },
    { code: "BC01", name: "一級卡", note: "最便宜", enabled: true, prices: p(250, 290, 360, 280, 330, 420) },
    { code: "BC03", name: "水彩紙", enabled: true, prices: p(380, 480, 660, 440, 570, 790) },
    { code: "BC04", name: "來妮子", enabled: true, prices: p(270, 330, 440, 310, 390, 520) },
    { code: "BC05", name: "象牙卡", enabled: true, prices: p(270, 330, 440, 310, 390, 520) },
    { code: "BC06", name: "超級合成卡", note: "完全防水、濕不破", enabled: true, prices: p(320, 390, 530, 370, 460, 640) },
    { code: "BC07", name: "頂級象牙卡", note: "有厚度", enabled: true, prices: p(360, 460, 640, 420, 550, 780) },
    { code: "BC08", name: "星幻紙", note: "閃亮亮", enabled: true, prices: p(490, 640, 920, 560, 740, 1060) }
  ],
  shipping: {
    DELIVERY: { label: "宅配", fee: 100, enabled: true },
    PICKUP: { label: "7-11 超商交貨便", fee: 60, enabled: true }
  }
};

export const printPricingKey = "print:pricing";
const maxPrice = 1_000_000;
const okPrice = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0 && v <= maxPrice;
const okFee = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= maxPrice;
const str = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";

/** Reads saved pricing; anything malformed falls back to the defaults so the order page never breaks. */
export function parsePricing(json: string | null | undefined): PrintPricing {
  if (!json) return defaultPricing;
  try {
    const raw = JSON.parse(json) as Partial<PrintPricing>;
    const materials = (Array.isArray(raw.materials) ? raw.materials : []).flatMap((m): PrintMaterial[] => {
      const code = str(m?.code, 10), name = str(m?.name, 40);
      if (!/^[A-Za-z0-9]{2,10}$/.test(code) || !name) return [];
      const prices = { 1: {}, 2: {} } as PrintMaterial["prices"];
      for (const s of printSides) for (const q of printQuantities) {
        const v = m?.prices?.[s]?.[q];
        prices[s][q] = okPrice(v) ? v : null;
      }
      return [{ code, name, note: str(m?.note, 40) || undefined, enabled: m?.enabled !== false, prices }];
    });
    if (!materials.length || new Set(materials.map(m => m.code)).size !== materials.length) return defaultPricing;
    const shipping = {} as PrintPricing["shipping"];
    for (const k of shippingMethods) {
      const v = raw.shipping?.[k];
      shipping[k] = { label: defaultPricing.shipping[k].label, fee: okFee(v?.fee) ? v.fee : defaultPricing.shipping[k].fee, enabled: v?.enabled !== false };
    }
    if (!shippingMethods.some(k => shipping[k].enabled)) shipping.DELIVERY.enabled = true;
    return { materials, shipping };
  } catch {
    return defaultPricing;
  }
}

/** What customers can pick: enabled items that have at least one price. */
export const activeMaterials = (pricing: PrintPricing) =>
  pricing.materials.filter(m => m.enabled && printSides.some(s => printQuantities.some(q => m.prices[s][q])));
export const activeShipping = (pricing: PrintPricing) => shippingMethods.filter(k => pricing.shipping[k].enabled);

export const bankInfo = {
  bank: "國泰世華",
  bankCode: "013",
  branch: "彰化分行",
  account: "047035010455",
  holder: "華茜商行曾華茜"
};

/** 名片成品 90×54 mm，含出血 92×56 mm。圖檔長寬比在這個範圍內就當作名片比例（直式、橫式都可以）。 */
export const cardRatio = { min: 1.55, max: 1.75 };
/** 短邊低於這個像素數，印出來可能模糊（約 270 dpi）。 */
export const lowResShortSide = 600;
export const maxPrintFileBytes = 4 * 1024 * 1024;
export const printFileTypes = ["image/png", "image/jpeg"] as const;

export const printStatuses = {
  AWAITING_PAYMENT: "待付款",
  REPORTED: "客人已回報付款",
  PAID: "已確認收款",
  PRINTING: "已送印",
  SHIPPED: "已出貨／可取件",
  CANCELLED: "已取消"
} as const;
export type PrintStatus = keyof typeof printStatuses;
export const isPrintStatus = (v: unknown): v is PrintStatus => typeof v === "string" && Object.hasOwn(printStatuses, v);

export function printPrice(pricing: PrintPricing, code: string, sides: number, qty: number, shipping: string) {
  const m = activeMaterials(pricing).find(x => x.code === code);
  if (!m || (sides !== 1 && sides !== 2) || !printQuantities.includes(qty as PrintQty) || !shippingMethods.includes(shipping as ShippingMethod)) return null;
  const ship = pricing.shipping[shipping as ShippingMethod];
  const price = m.prices[sides as PrintSides][qty as PrintQty];
  if (!price || !ship.enabled) return null;
  return { material: m, price, shippingFee: ship.fee, total: price + ship.fee };
}

export type ImageCheck = { ok: true; warning?: string; crop?: true } | { ok: false; error: string };

/** 比例不對但還差不多的圖，會置中裁成 92×56（或 56×92）再印；差太多就請客人重做。 */
export const cropRatio = { min: 1.25, max: 2.2 };

/** 置中、填滿：把圖裁成名片含留邊的比例，回傳要留下的範圍（像素）。 */
export function cardCrop(width: number, height: number) {
  const target = height > width ? 56 / 92 : 92 / 56;
  if (width / height > target) {
    const w = Math.round(height * target);
    return { left: Math.floor((width - w) / 2), top: 0, width: w, height };
  }
  const h = Math.round(width / target);
  return { left: 0, top: Math.floor((height - h) / 2), width, height: h };
}

/** 檢查圖片是不是名片比例、解析度夠不夠。 */
export function checkCardImage(width: number, height: number): ImageCheck {
  if (!(width > 0 && height > 0)) return { ok: false, error: "讀不到圖片尺寸，請換一張圖。" };
  const ratio = Math.max(width, height) / Math.min(width, height);
  if (ratio < cropRatio.min || ratio > cropRatio.max) {
    return { ok: false, error: `圖片比例差太多，不像名片（目前 ${width}×${height}）。請改成 92×56 mm 或 90×54 mm 的比例（直式、橫式都可以），可以參考上面「圖片尺寸不對怎麼辦」。` };
  }
  if (ratio < cardRatio.min || ratio > cardRatio.max) {
    const c = cardCrop(width, height);
    return { ok: true, crop: true, warning: `你的圖比例不對（目前 ${width}×${height}），印刷時會置中裁成名片比例，灰色的部分會被切掉。請確認文字都還在藍框裡面${Math.min(c.width, c.height) < lowResShortSide ? "，而且圖片偏小，印出來可能會模糊" : ""}。` };
  }
  if (Math.min(width, height) < lowResShortSide) {
    return { ok: true, warning: `圖片只有 ${width}×${height} 像素，印出來可能會模糊，建議用 1087×661 以上。` };
  }
  return { ok: true };
}

export const isLast5 = (v: unknown): v is string => typeof v === "string" && /^\d{5}$/.test(v);

const twd = (n: number) => "NT$" + n.toLocaleString("zh-TW");
export const formatTwd = twd;


/** 名片下單用的官方 LINE（@509nbhbb）。 */
export const printLineUrl = "https://lin.ee/V0ooiaY";
export const printLineId = "@509nbhbb";

/** 圖檔是否已含出血：INCLUDED＝92×56 mm（四邊各 1 mm 出血），TRIM＝只有成品 90×54 mm。 */
export type BleedMode = "INCLUDED" | "TRIM";
export const isBleedMode = (v: unknown): v is BleedMode => v === "INCLUDED" || v === "TRIM";
export const card = { trimW: 90, trimH: 54, bleed: 1, safe: 3 };
/** 依長寬比猜：比較接近 92:56 就當作已含出血。 */
export function guessBleed(width: number, height: number): BleedMode {
  const r = Math.max(width, height) / Math.min(width, height);
  const withBleed = (card.trimW + 2 * card.bleed) / (card.trimH + 2 * card.bleed);
  return Math.abs(r - withBleed) <= Math.abs(r - card.trimW / card.trimH) ? "INCLUDED" : "TRIM";
}
export const bleedLabels: Record<BleedMode, string> = { INCLUDED: "我的圖有多留邊（92×56 mm）", TRIM: "我的圖剛好是名片大小（90×54 mm）" };

