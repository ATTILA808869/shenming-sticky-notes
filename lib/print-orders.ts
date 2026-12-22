import { randomBytes, randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { cardCrop, checkCardImage, formatTwd, isLast5, shippingLabels, maxPrintFileBytes, parsePricing, printPrice, printPricingKey } from "@/lib/print-shop";

/** Uploads that never became part of an order are dropped after this long. */
const orphanMs = 24 * 60 * 60 * 1000;

/** Prices and items as set in the admin; the built-in table until the admin saves one. */
export async function getPrintPricing() {
  const row = await prisma.siteContent.findUnique({ where: { key: printPricingKey }, select: { body: true } });
  return parsePricing(row?.body);
}

export class PrintOrderError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

/** Requests must come from the site's own pages. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return request.headers.get("sec-fetch-site") !== "cross-site"
    && !(origin && (!URL.canParse(origin) || new URL(origin).host !== host));
}

const sniff = (b: Buffer) =>
  b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "image/png"
    : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "image/jpeg" : null;

const cleanName = (name: string) => name.replace(/[\u0000-\u001f\\/:*?"<>|]+/g, "_").slice(-120) || "image";

/** Keeps the customer's file byte for byte when it is card-shaped; a file a little off is cut to the card centred, as the preview shows. */
export async function storePrintFile(file: File, side: string) {
  if (side !== "FRONT" && side !== "BACK") throw new PrintOrderError("請指定正面或背面。");
  if (file.size > maxPrintFileBytes) throw new PrintOrderError("圖檔超過 4 MB，請壓縮後再上傳。");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = sniff(bytes);
  if (!mime) throw new PrintOrderError("只能上傳 PNG 或 JPG 圖檔。");
  const meta = await sharp(bytes).metadata().catch(() => null);
  if (!meta?.width || !meta.height) throw new PrintOrderError("讀不到這張圖片，請換一張 PNG 或 JPG。");
  // EXIF orientation 5–8 means the picture is shown rotated by 90°.
  let [width, height] = (meta.orientation ?? 1) >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];
  const check = checkCardImage(width, height);
  if (!check.ok) throw new PrintOrderError(check.error);
  let stored = bytes;
  if (check.crop) {
    const c = cardCrop(width, height);
    const img = sharp(bytes).rotate().extract(c);
    stored = await (mime === "image/png" ? img.png() : img.jpeg({ quality: 95 })).toBuffer();
    [width, height] = [c.width, c.height];
  }
  await prisma.printFile.deleteMany({ where: { orderId: null, createdAt: { lt: new Date(Date.now() - orphanMs) } } }).catch(() => undefined);
  const id = randomUUID();
  await prisma.printFile.create({ data: { id, side, fileName: cleanName(file.name), mime, bytes: stored, width, height } });
  return { id, width, height, cropped: Boolean(check.crop), warning: check.warning };
}

const text = (max: number) => z.string().trim().max(max);
export const orderInput = z.object({
  materialCode: z.string(),
  sides: z.union([z.literal(1), z.literal(2)]),
  quantity: z.number().int(),
  shippingMethod: z.enum(["DELIVERY", "PICKUP"]),
  frontFileId: z.string().uuid(),
  backFileId: z.string().uuid().optional(),
  frontBleed: z.enum(["INCLUDED", "TRIM"]).optional(),
  backBleed: z.enum(["INCLUDED", "TRIM"]).optional(),
  name: text(60).min(1, "請填寫姓名"),
  phone: text(30).regex(/^[0-9+\-()# ]{8,30}$/, "請填寫正確的電話"),
  email: z.string().trim().max(120).optional(),
  address: text(200).optional(),
  invoiceTitle: text(100).optional(),
  taxId: z.string().trim().regex(/^(\d{8})?$/, "統一編號是 8 位數字").optional(),
  note: text(500).optional()
});

const orderNo = () => {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "2-digit", month: "2-digit", day: "2-digit" }).format(new Date()).replaceAll("-", "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "P" + d + "-" + Array.from(randomBytes(4), b => alphabet[b % alphabet.length]).join("");
};

export async function createPrintOrder(raw: unknown) {
  const parsed = orderInput.safeParse(raw);
  if (!parsed.success) throw new PrintOrderError(parsed.error.issues[0]?.message ?? "訂單資料不完整。");
  const input = parsed.data;
  const price = printPrice(await getPrintPricing(), input.materialCode, input.sides, input.quantity, input.shippingMethod);
  if (!price) throw new PrintOrderError("請重新選擇材質、面數與數量。");
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new PrintOrderError("請填寫正確的 Email。");
  if (input.shippingMethod === "PICKUP" && !input.email) throw new PrintOrderError("7-11 交貨便請填寫收件人 Email。");
  if (!input.address) throw new PrintOrderError(input.shippingMethod === "DELIVERY" ? "宅配請填寫收件地址。" : "請填寫指定的 7-11 門市（店名或店號）。");
  if (input.sides === 2 && !input.backFileId) throw new PrintOrderError("雙面印刷請上傳背面圖檔。");
  const fileIds = input.sides === 2 ? [input.frontFileId, input.backFileId!] : [input.frontFileId];
  const files = await prisma.printFile.findMany({ where: { id: { in: fileIds }, orderId: null }, select: { id: true, side: true } });
  const sideOf = new Map(files.map(f => [f.id, f.side]));
  if (sideOf.get(input.frontFileId) !== "FRONT" || (input.sides === 2 && sideOf.get(input.backFileId!) !== "BACK")) {
    throw new PrintOrderError("圖檔已失效，請重新上傳。");
  }
  const id = randomUUID();
  const token = randomBytes(24).toString("base64url");
  for (let attempt = 0; ; attempt++) {
    try {
      const no = orderNo();
      await prisma.$transaction([
        prisma.printOrder.create({ data: {
          id, token, orderNo: no,
          materialCode: price.material.code, materialName: price.material.name,
          sides: input.sides, quantity: input.quantity, price: price.price,
          shippingMethod: input.shippingMethod, shippingFee: price.shippingFee, total: price.total,
          name: input.name, phone: input.phone, email: input.email || null,
          address: input.address,
          invoiceTitle: input.invoiceTitle || null, taxId: input.taxId || null, note: input.note || null
        } }),
        prisma.printFile.updateMany({ where: { id: input.frontFileId, orderId: null }, data: { orderId: id, bleed: input.frontBleed ?? null } }),
        ...(input.sides === 2 ? [prisma.printFile.updateMany({ where: { id: input.backFileId!, orderId: null }, data: { orderId: id, bleed: input.backBleed ?? null } })] : [])
      ]);
      const notice = [
        "🆕 新的名片訂單 " + no,
        `${price.material.name}・${input.sides === 2 ? "雙面" : "單面"}・${input.quantity} 張`,
        `${shippingLabels[input.shippingMethod]}：${input.address ?? ""}`,
        `收件人：${input.name}　${input.phone}`,
        `金額：${formatTwd(price.total)}（待付款）`,
        adminLink()
      ].join("\n");
      return { token, orderNo: no, notice };
    } catch (e) {
      if (attempt < 3 && (e as { code?: string }).code === "P2002") continue;
      throw e;
    }
  }
}

export async function reportPayment(token: string, last5: unknown) {
  if (!isLast5(last5)) throw new PrintOrderError("請輸入 5 位數字的帳戶後五碼。");
  const order = await prisma.printOrder.findUnique({ where: { token }, select: { id: true, status: true, orderNo: true, name: true, total: true } });
  if (!order) throw new PrintOrderError("找不到這筆訂單。", 404);
  if (order.status === "CANCELLED") throw new PrintOrderError("這筆訂單已取消，請聯絡官方 LINE。", 409);
  await prisma.printOrder.update({
    where: { id: order.id },
    data: { last5, reportedAt: new Date(), ...(order.status === "AWAITING_PAYMENT" ? { status: "REPORTED" } : {}) }
  });
  return ["💰 客人回報已付款 " + order.orderNo, `訂購人：${order.name}`, `金額：${formatTwd(order.total)}`, `匯款帳戶後五碼：${last5}`, "請核對入帳後到後台改成「已確認收款」。", adminLink()].join("\n");
}

const adminLink = () => (process.env.SITE_ADMIN_ORIGIN?.trim() || "https://shenming-sticky-notes.vercel.app").replace(/\/$/, "") + "/admin/print-orders";

export const getOrderByToken = (token: string) => prisma.printOrder.findUnique({
  where: { token },
  select: { orderNo: true, status: true, materialName: true, sides: true, quantity: true, price: true, shippingMethod: true,
    shippingFee: true, total: true, name: true, last5: true, createdAt: true }
});

/** Digits only, so "0912-345-678" and "0912345678" match. */
export const phoneDigits = (phone: string) => phone.replace(/\D/g, "");

/** A customer's own orders, found by the phone they ordered with. Only what the order page already shows. */
export async function findOrdersByPhone(phone: unknown) {
  const digits = typeof phone === "string" ? phoneDigits(phone) : "";
  if (digits.length < 8 || digits.length > 15) throw new PrintOrderError("請輸入下單時填的電話。");
  return prisma.$queryRaw<{ orderNo: string; token: string; status: string; materialName: string; sides: number;
    quantity: number; shippingMethod: string; total: number; last5: string | null; createdAt: Date }[]>`
    SELECT "orderNo", "token", "status", "materialName", "sides", "quantity", "shippingMethod", "total", "last5", "createdAt"
    FROM "PrintOrder" WHERE regexp_replace("phone", '[^0-9]', '', 'g') = ${digits}
    ORDER BY "createdAt" DESC LIMIT 20`;
}
