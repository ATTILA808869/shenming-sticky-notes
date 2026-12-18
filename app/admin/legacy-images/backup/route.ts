import { legacyBackup } from "@/lib/legacy-images";
import { siteAdminAuthorized } from "@/lib/site-admin";

export const dynamic = "force-dynamic";

/** Downloads the original text of every field that still holds inline images, before anything is moved. */
export async function GET() {
  if (!await siteAdminAuthorized()) return new Response("官網後台登入已逾時，請重新登入。", { status: 401 });
  const backup = await legacyBackup();
  const stamp = backup.createdAt.slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  // Streamed a field at a time: a large backup stays within the host's limit for buffered responses.
  const encoder = new TextEncoder();
  const head = JSON.stringify({ kind: backup.kind, version: backup.version, createdAt: backup.createdAt }).slice(0, -1) + ',"items":[';
  const parts = [head, ...backup.items.map((item, i) => (i ? "," : "") + JSON.stringify(item)), "]}"];
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = parts.shift();
      if (next === undefined) controller.close();
      else controller.enqueue(encoder.encode(next));
    }
  });
  return new Response(body, { headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Disposition": `attachment; filename="shenming-legacy-images-${stamp}.json"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff"
  } });
}
