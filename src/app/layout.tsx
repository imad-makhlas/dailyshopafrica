import type { Metadata } from "next";
import { getStorefrontLanguage } from "@/data/storefront-language";
import { siteOrigin } from "@/domain/seo";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "DailyShop Africa", template: "%s | DailyShop Africa" },
  description: "Découvrez la sélection DailyShop Africa et choisissez le catalogue disponible dans votre pays.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getStorefrontLanguage();
  return <html lang={language}><body>{children}</body></html>;
}
