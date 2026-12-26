import { NextResponse, type NextRequest } from "next/server";
import { backOfficeEnabled, canAccessAdmin } from "@/admin/access";

export function proxy(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (!backOfficeEnabled()) return new NextResponse("Introuvable", { status: 404, headers });
  if (!canAccessAdmin(request.headers.get("authorization"))) {
    return new NextResponse("Authentification requise", {
      status: 401, headers: { ...headers, "WWW-Authenticate": 'Basic realm="DailyShop Africa", charset="UTF-8"' },
    });
  }
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
