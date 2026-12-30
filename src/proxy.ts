import { NextResponse, type NextRequest } from "next/server";
import { backOfficeEnabled } from "@/admin/access";
import { marketCountryHeader } from "@/domain/markets";

export function proxy(request: NextRequest) {
  const country = /^\/([a-z]{2})(?:\/|$)/.exec(request.nextUrl.pathname)?.[1];
  if (country) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(marketCountryHeader, country);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (!backOfficeEnabled()) return new NextResponse("Introuvable", { status: 404, headers });
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
  return response;
}

export const config = { matcher: ["/admin/:path*", "/:country([a-z]{2})/:path*"] };
