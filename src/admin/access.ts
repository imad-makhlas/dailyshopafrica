import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const sessionCookie = "dailyshop_admin";
const sessionLifetime = 8 * 60 * 60;
const cookieOptions = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/admin" } as const;

export function backOfficeEnabled() {
  return Boolean(process.env.ADMIN_USERNAME && (process.env.ADMIN_PASSWORD?.length ?? 0) >= 24);
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function checkAdminCredentials(username: string, password: string) {
  if (!backOfficeEnabled()) return false;
  const matchingUsername = timingSafeEqual(digest(username), digest(process.env.ADMIN_USERNAME!));
  const matchingPassword = timingSafeEqual(digest(password), digest(process.env.ADMIN_PASSWORD!));
  return matchingUsername && matchingPassword;
}

function signExpiry(expiry: string) {
  return createHmac("sha256", process.env.ADMIN_PASSWORD!)
    .update(JSON.stringify(["dailyshop-admin-session", process.env.ADMIN_USERNAME, expiry]))
    .digest("base64url");
}

export async function hasAdminSession() {
  if (!backOfficeEnabled()) return false;
  const token = (await cookies()).get(sessionCookie)?.value ?? "";
  const match = /^(\d{1,12})\.([\w-]{43})$/.exec(token);
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  return timingSafeEqual(Buffer.from(match[2]), Buffer.from(signExpiry(match[1])));
}

export async function setAdminSession() {
  const expiry = String(Math.floor(Date.now() / 1000) + sessionLifetime);
  (await cookies()).set(sessionCookie, `${expiry}.${signExpiry(expiry)}`, { ...cookieOptions, maxAge: sessionLifetime });
}

export async function clearAdminSession() {
  (await cookies()).set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
}
