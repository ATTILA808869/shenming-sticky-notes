// 名片線上下單：材質、價格、運費、匯款資訊與付款通知文字。改價格或帳號只要改這個檔案。

export type PrintSides = 1 | 2;
export type PrintQty = 200 | 300 | 500;
export type ShippingMethod = "DELIVERY" | "PICKUP";

export interface PrintMaterial {
  code: string;
  name: string;
  note?: string;
  /** 價格：[單面, 雙面]，依 200／300／500 張 */
  prices: Record<PrintSides, Record<PrintQty, number>>;
}

export const printQuantities: PrintQty[] = [200, 300, 500];

const p = (s200: number, s300: number, s500: number, d200: number, d300: number, d500: number) =>
  ({ 1: { 200: s200, 300: s300, 500: s500 }, 2: { 200: d200, 300: d300, 500: d500 } }) as PrintMaterial["prices"];

/** 價格取自溱鋐交接包的名片價目表（contract/cards.json）。 */
export const printMaterials: PrintMaterial[] = [
  { code: "BC02", name: "雙面霧卡", note: "最常用", prices: p(290, 360, 480, 330, 420, 560) },
  { code: "BC01", name: "一級卡", note: "最便宜", prices: p(250, 290, 360, 280, 330, 420) },
  { code: "BC03", name: "水彩紙", prices: p(380, 480, 660, 440, 570, 790) },
  { code: "BC04", name: "來妮子", prices: p(270, 330, 440, 310, 390, 520) },
  { code: "BC05", name: "象牙卡", prices: p(270, 330, 440, 310, 390, 520) },
  { code: "BC06", name: "超級合成卡", note: "完全防水、濕不破", prices: p(320, 390, 530, 370, 460, 640) },
  { code: "BC07", name: "頂級象牙卡", note: "有厚度", prices: p(360, 460, 640, 420, 550, 780) },
  { code: "BC08", name: "星幻紙", note: "閃亮亮", prices: p(490, 640, 920, 560, 740, 1060) }
];

export const shippingOptions: Record<ShippingMethod, { label: string; fee: number }> = {
  DELIVERY: { label: "宅配", fee: 100 },
  PICKUP: { label: "自取", fee: 0 }
};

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

export const findMaterial = (code: string) => printMaterials.find(m => m.code === code);

export function printPrice(code: string, sides: number, qty: number, shipping: string) {
  const m = findMaterial(code);
  if (!m || (sides !== 1 && sides !== 2) || !printQuantities.includes(qty as PrintQty) || !Object.hasOwn(shippingOptions, shipping)) return null;
  const price = m.prices[sides as PrintSides][qty as PrintQty];
  const shippingFee = shippingOptions[shipping as ShippingMethod].fee;
  return { material: m, price, shippingFee, total: price + shippingFee };
}

export type ImageCheck = { ok: true; warning?: string } | { ok: false; error: string };

/** 檢查圖片是不是名片比例、解析度夠不夠。 */
export function checkCardImage(width: number, height: number): ImageCheck {
  if (!(width > 0 && height > 0)) return { ok: false, error: "讀不到圖片尺寸，請換一張圖。" };
  const ratio = Math.max(width, height) / Math.min(width, height);
  if (ratio < cardRatio.min || ratio > cardRatio.max) {
    return { ok: false, error: `圖片比例不像名片（目前 ${width}×${height}）。請用 92×56 mm（含出血）或 90×54 mm 的比例。` };
  }
  if (Math.min(width, height) < lowResShortSide) {
    return { ok: true, warning: `圖片只有 ${width}×${height} 像素，印出來可能會模糊，建議用 1087×661 以上。` };
  }
  return { ok: true };
}

export const isLast5 = (v: unknown): v is string => typeof v === "string" && /^\d{5}$/.test(v);

const twd = (n: number) => "NT$" + n.toLocaleString("zh-TW");
export const formatTwd = twd;

/** 客人複製後貼到官方 LINE 的「已付款」通知。 */
export function paymentNotice(o: { orderNo: string; name: string; total: number; last5: string }) {
  return [
    "【已完成轉帳通知】",
    `訂單編號：${o.orderNo}`,
    `訂購人：${o.name}`,
    `轉帳金額：${twd(o.total)}`,
    `匯款帳戶後五碼：${o.last5}`,
    "麻煩幫我確認，謝謝！"
  ].join("\n");
}

/** 名片下單用的官方 LINE（@509nbhbb）。 */
export const printLineUrl = "https://lin.ee/V0ooiaY";
export const printLineId = "@509nbhbb";
