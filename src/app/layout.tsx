import type { Metadata } from "next";
import { siteOrigin } from "@/domain/seo";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "DailyShop Africa", template: "%s | DailyShop Africa" },
  description: "Découvrez la sélection DailyShop Africa et choisissez le catalogue disponible dans votre pays.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
