import { z } from "zod";
import { recordSiteView } from "@/lib/site-traffic-data";
import { publicTrafficPath, trafficSource } from "@/lib/site-traffic";

const view = z.object({
  id: z.string().uuid(),
  visitor: z.string().uuid(),
  path: z.string().max(450),
  source: z.string().max(150).nullable()
});
const response = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

async function readView(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  let length = 0, json = "";
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.length;
      if (length > 1024) { await reader.cancel(); return null; }
      json += decoder.decode(part.value, { stream: true });
    }
    const parsed = view.safeParse(JSON.parse(json + decoder.decode()));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return response(204);
  const headers = request.headers;
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? new URL(request.url).host;
  const origin = headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host || headers.get("sec-fetch-site") === "cross-site") return response(403);
  if (headers.get("dnt") === "1" || headers.get("sec-gpc") === "1"
    || /bot|crawler|spider|slurp|headless|facebookexternalhit/i.test(headers.get("user-agent") ?? "")) return response(204);
  if (!/^application\/json(?:;|$)/i.test(headers.get("content-type") ?? "")) return response(415);
  const signal = await readView(request);
  const path = signal && publicTrafficPath(signal.path);
  if (!signal || !path) return response(400);
  try {
    await recordSiteView({ ...signal, path, source: trafficSource(signal.source, new URL(origin).hostname) });
    return response(204);
  } catch {
    return response(503);
  }
}
