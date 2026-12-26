import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://dailyshopafrica.store"),
  title: { default: "DailyShop Africa", template: "%s | DailyShop Africa" },
  description: "Découvrez notre sélection maison, tech, beauté et lifestyle en Côte d’Ivoire.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
