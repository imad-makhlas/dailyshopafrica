"use server";

import { cookies } from "next/headers";
import { getStorefrontLanguagePreferenceCookie } from "@/data/storefront-language";
import { isStorefrontLanguage } from "@/domain/storefront-copy";

export async function setStorefrontLanguage(form: FormData) {
  const language = form.get("language");
  if (!isStorefrontLanguage(language)) return;

  const cookieName = await getStorefrontLanguagePreferenceCookie();
  (await cookies()).set(cookieName, language, {
    path: "/", sameSite: "lax", httpOnly: true, maxAge: 365 * 24 * 60 * 60,
  });
}
