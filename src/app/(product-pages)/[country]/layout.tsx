import { ProductPageFooter, ProductPageHeader } from "@/components/storefront/chrome";
import { requireMarket } from "@/data/storefront";

export default async function ProductLayout({ children, params }: LayoutProps<"/[country]">) {
  const { country } = await params;
  const market = await requireMarket(country);
  return <>
    <ProductPageHeader market={market} />
    <main id="contenu">{children}</main>
    <ProductPageFooter market={market} />
  </>;
}
