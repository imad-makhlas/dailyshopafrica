import { ProductPageFooter, ProductPageHeader } from "@/components/storefront/chrome";
import type { Market } from "@/domain/markets";

export function ProductPageShell({ children, market }: { children: React.ReactNode; market: Market }) {
  return <>
    <ProductPageHeader market={market} />
    <main id="contenu">{children}</main>
    <ProductPageFooter market={market} />
  </>;
}
