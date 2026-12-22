import { NextResponse } from "next/server";
import { handleLineEvents, lineConfig, validLineSignature } from "@/lib/line-notify";

/** Webhook for the official LINE account, used only to bind who receives order notices. */
export async function POST(request: Request) {
  const config = lineConfig();
  if (!config) return new NextResponse("LINE is not configured", { status: 503 });
  const body = await request.text();
  if (!validLineSignature(config.secret, body, request.headers.get("x-line-signature"))) return new NextResponse("bad signature", { status: 401 });
  try {
    await handleLineEvents((JSON.parse(body) as { events?: [] }).events ?? []);
  } catch (e) {
    console.error(e);
  }
  return NextResponse.json({ ok: true });
}
