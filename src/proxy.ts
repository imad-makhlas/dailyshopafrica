import { NextResponse } from "next/server";
import { backOfficeEnabled } from "@/admin/access";

export function proxy() {
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (!backOfficeEnabled()) return new NextResponse("Introuvable", { status: 404, headers });
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
