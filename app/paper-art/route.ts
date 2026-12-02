import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function GET() {
  const html = (await readFile(join(process.cwd(), "paper-art-decorator-mobile.html"), "utf8"))
    .replace(/<button id="save">[^<]*<\/button>/, "");
  return new Response(html, { headers: {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"
  } });
}
