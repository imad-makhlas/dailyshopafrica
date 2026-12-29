"use server";

import { cookies } from "next/headers";
import { storefrontLanguageCookie } from "@/data/storefront-language";

export async function setStorefrontLanguage(form: FormData) {
  const language = form.get("language");
  if (language !== "fr" && language !== "en") return;

  (await cookies()).set(storefrontLanguageCookie, language, {
    path: "/", sameSite: "lax", httpOnly: true, maxAge: 365 * 24 * 60 * 60,
  });
}
