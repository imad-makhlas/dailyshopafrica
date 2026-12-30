import type { Metadata } from "next";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { siteOrigin } from "@/domain/seo";
import "@fontsource-variable/inter";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getStorefrontCopy();
  return {
    metadataBase: new URL(siteOrigin),
    title: { default: "DailyShop Africa", template: "%s | DailyShop Africa" },
    description: seo.site,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getStorefrontLanguage();
  return <html lang={language}><body>{children}</body></html>;
}
