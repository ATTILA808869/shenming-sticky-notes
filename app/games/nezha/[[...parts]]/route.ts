const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

// Keep legacy bookmarks working without loading the archived game or its database code.
export function GET() {
  return new Response(null, { status: 307, headers: { ...headers, Location: "/" } });
}

export const HEAD = GET;

function retired() {
  return new Response(null, { status: 410, headers });
}

export { retired as POST, retired as PUT, retired as PATCH, retired as DELETE, retired as OPTIONS };
