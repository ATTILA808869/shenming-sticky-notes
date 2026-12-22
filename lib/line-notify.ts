import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

// 新名片訂單、客人回報付款時，用官方 LINE（Messaging API）推播給店家。
// 需要在伺服器環境變數設定 LINE_CHANNEL_SECRET 與 LINE_CHANNEL_ACCESS_TOKEN。

const targetsKey = "print:line-targets";
const codeKey = "print:line-bind-code";
const codeMinutes = 30;

export interface LineTarget { id: string; label: string; addedAt: string }

export const lineConfig = () => {
  const secret = process.env.LINE_CHANNEL_SECRET?.trim();
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
  return secret && token ? { secret, token } : null;
};

export function validLineSignature(secret: string, body: string, signature: string | null) {
  if (!signature) return false;
  const want = createHmac("sha256", secret).update(body).digest();
  const got = Buffer.from(signature, "base64");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function getLineTargets(): Promise<LineTarget[]> {
  const row = await prisma.siteContent.findUnique({ where: { key: targetsKey }, select: { body: true } });
  try {
    const list = JSON.parse(row?.body ?? "[]");
    return Array.isArray(list) ? list.filter(t => typeof t?.id === "string" && /^[UCR][0-9a-f]{32}$/.test(t.id)) : [];
  } catch { return []; }
}

async function saveTargets(list: LineTarget[]) {
  const body = JSON.stringify(list.slice(0, 10));
  await prisma.siteContent.upsert({ where: { key: targetsKey }, create: { key: targetsKey, title: "名片訂單 LINE 通知對象", body }, update: { body } });
}

export async function removeLineTarget(id: string) {
  await saveTargets((await getLineTargets()).filter(t => t.id !== id));
}

/** A six-digit code the admin sends to the official account to start receiving notices. */
export async function newBindCode() {
  const code = String(randomInt(100000, 1000000));
  const body = JSON.stringify({ code, expires: Date.now() + codeMinutes * 60_000 });
  await prisma.siteContent.upsert({ where: { key: codeKey }, create: { key: codeKey, title: "LINE 通知綁定碼", body }, update: { body } });
  return code;
}

export async function currentBindCode() {
  const row = await prisma.siteContent.findUnique({ where: { key: codeKey }, select: { body: true } });
  try {
    const v = JSON.parse(row?.body ?? "null");
    return v && typeof v.code === "string" && v.expires > Date.now() ? { code: v.code as string, expires: new Date(v.expires) } : null;
  } catch { return null; }
}

async function lineApi(path: string, payload: object) {
  const config = lineConfig();
  if (!config) return false;
  const res = await fetch((process.env.LINE_API_BASE || "https://api.line.me") + "/v2/bot/message/" + path, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + config.token },
    body: JSON.stringify(payload)
  }).catch(() => null);
  if (!res?.ok) console.error("LINE", path, res?.status, await res?.text().catch(() => ""));
  return Boolean(res?.ok);
}

const reply = (replyToken: string, text: string) => lineApi("reply", { replyToken, messages: [{ type: "text", text }] });

/** Sends one text to every bound target. Returns how many got it. */
export async function notifyShop(text: string) {
  if (!lineConfig()) return 0;
  const targets = await getLineTargets().catch(() => []);
  const sent = await Promise.all(targets.map(t => lineApi("push", { to: t.id, messages: [{ type: "text", text: text.slice(0, 4900) }] })));
  return sent.filter(Boolean).length;
}

type LineEvent = { type?: string; replyToken?: string; source?: { type?: string; userId?: string; groupId?: string; roomId?: string }; message?: { type?: string; text?: string } };

/** Handles "綁定 123456" and "取消訂單通知" sent to the official account; everything else is left for the normal chat. */
export async function handleLineEvents(events: LineEvent[]) {
  for (const e of events) {
    if (e.type !== "message" || e.message?.type !== "text" || !e.replyToken) continue;
    const text = (e.message.text ?? "").trim();
    const src = e.source;
    const id = src?.groupId ?? src?.roomId ?? src?.userId;
    if (!id) continue;
    const bind = /^綁定\s*(\d{6})$/.exec(text);
    if (bind) {
      const code = await currentBindCode();
      if (!code || code.code !== bind[1]) { await reply(e.replyToken, "綁定碼不正確或已過期，請到官網後台重新產生。"); continue; }
      const list = await getLineTargets();
      if (!list.some(t => t.id === id)) list.push({ id, label: src?.groupId ? "群組" : src?.roomId ? "聊天室" : "個人", addedAt: new Date().toISOString() });
      await saveTargets(list);
      await prisma.siteContent.deleteMany({ where: { key: codeKey } });
      await reply(e.replyToken, "已設定：之後有新的名片訂單或客人回報付款，都會傳到這裡。");
    } else if (text === "取消訂單通知") {
      await removeLineTarget(id);
      await reply(e.replyToken, "已取消，這裡不會再收到名片訂單通知。");
    }
  }
}
