import type { Metadata } from "next";
import { siteOrigin } from "@/domain/seo";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "DailyShop Africa", template: "%s | DailyShop Africa" },
  description: "Découvrez notre sélection maison, tech, beauté et lifestyle en Côte d’Ivoire.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
