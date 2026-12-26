import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export function backOfficeEnabled() {
  return Boolean(process.env.ADMIN_USERNAME && (process.env.ADMIN_PASSWORD?.length ?? 0) >= 24);
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function canAccessAdmin(header: string | null) {
  if (!backOfficeEnabled() || !header?.startsWith("Basic ") || header.length > 2048) return false;
  const supplied = Buffer.from(header.slice(6), "base64").toString("utf8");
  const expected = `${process.env.ADMIN_USERNAME}:${process.env.ADMIN_PASSWORD}`;
  return timingSafeEqual(digest(supplied), digest(expected));
}
