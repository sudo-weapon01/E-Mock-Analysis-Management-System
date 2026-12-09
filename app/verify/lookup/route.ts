import { NextRequest, NextResponse } from "next/server";

/** Form submit on /verify → canonical /verify/[code] page. */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("code") ?? "";
  const code = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);
  return NextResponse.redirect(new URL(`/verify/${code || "INVALID000"}`, request.url));
}
