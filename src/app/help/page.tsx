import Link from "next/link";
import { ArrowUpRight, Heart, PackageOpen, Plus, Search, Truck, Wallet, type LucideIcon } from "lucide-react";
import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { marketNameInLanguage } from "@/domain/markets";
import { noIndex } from "@/domain/seo";
import styles from "@/components/storefront/mobile-store-home.module.css";

export async function generateMetadata() {
  return { title: (await getStorefrontCopy()).mobileHome.help, robots: noIndex };
}

const helpCopy = {
  fr: {
    title: "Besoin d’aide ?",
    find: { title: "Comment trouver un produit ?", answer: "Recherchez un nom ou ouvrez une catégorie. Touchez les curseurs à droite de la recherche pour choisir un prix maximum ou trier les résultats." },
    delivery: { title: "Où puis-je me faire livrer ?", answer: "Choisissez votre pays en haut de la page pour voir les offres disponibles. Consultez ci-dessous les modalités de livraison par pays." },
    payment: { title: "Quels sont les moyens de paiement ?", answer: "Les moyens de paiement dépendent de l’offre et du partenaire. Vérifiez les conditions sur la fiche produit." },
    favorites: { title: "Où retrouver mes favoris ?", answer: "Touchez le cœur d’une photo pour enregistrer un article dans ce navigateur. Touchez-le à nouveau pour le retirer. Effacer les données du site supprime aussi vos favoris." },
    orders: { title: "Qui s’occupe de ma commande ?", answer: "Le partenaire qui propose l’article assure la confirmation et la livraison. Pour une commande en cours, utilisez les coordonnées communiquées par le partenaire." },
  },
  en: {
    title: "Need help?",
    find: { title: "How do I find a product?", answer: "Search by name or open a category. Use the sliders next to search to narrow the results or sort by price." },
    delivery: { title: "Where can I get delivery?", answer: "Use the country menu at the top to see offers in your area. Check the delivery information for your country below." },
    payment: { title: "How do I pay?", answer: "Payment options depend on the offer and the partner. Check the product page before ordering." },
    favorites: { title: "Where are my favorites?", answer: "Tap the heart on a photo to save it in this browser. Tap it again to remove the item. Clearing site data also clears your favorites." },
    orders: { title: "Who handles my order?", answer: "The partner offering the product handles confirmation and delivery. For an existing order, use the contact details the partner provided." },
  },
  es: {
    title: "¿Necesitas ayuda?",
    find: { title: "¿Cómo encuentro un producto?", answer: "Busca por nombre o abre una categoría. Usa el botón de filtros junto al buscador para fijar un precio máximo u ordenar los resultados." },
    delivery: { title: "¿A dónde hacen envíos?", answer: "Elige tu país en la parte superior para ver las ofertas disponibles. Consulta abajo las condiciones de envío para tu país." },
    payment: { title: "¿Cuáles son los medios de pago?", answer: "Los medios de pago dependen de la oferta y del proveedor. Consulta las condiciones en la ficha del producto." },
    favorites: { title: "¿Dónde encuentro mis favoritos?", answer: "Toca el corazón de una foto para guardar el artículo en este navegador. Tócalo de nuevo para quitarlo. Si borras los datos del sitio, también se borran tus favoritos." },
    orders: { title: "¿Quién gestiona mi pedido?", answer: "El proveedor que ofrece el producto gestiona la confirmación y la entrega. Si ya hiciste un pedido, usa los datos de contacto que te proporcionó el proveedor." },
  },
};

export default async function Help() {
  const [markets, categories, t, language] = await Promise.all([
    getMarkets(), getMarketCategories(), getStorefrontCopy(), getStorefrontLanguage(),
  ]);
  const copy = helpCopy[language];
  const questions: { icon: LucideIcon; title: string; answer: string; href?: string; link?: string }[] = [
    { icon: Search, ...copy.find, href: "/products", link: t.mobileHome.browse },
    { icon: Truck, ...copy.delivery },
    { icon: Wallet, ...copy.payment },
    { icon: Heart, ...copy.favorites, href: "/favorites", link: t.mobileHome.myFavorites },
    { icon: PackageOpen, ...copy.orders },
  ];
  return <>
    <StoreHeader categories={categories} />
    <main id="contenu" className={styles.helpPage}>
      <h1>{copy.title}</h1>
      {questions.map(({ icon: Icon, title, answer, href, link }) => <details key={title} name="help">
        <summary><Icon size={19} aria-hidden /><span>{title}</span><Plus size={19} aria-hidden /></summary>
        <div><p>{answer}</p>
          {href && <Link href={href}>{link}<ArrowUpRight size={16} aria-hidden /></Link>}
          {Icon === Truck && markets.map(market =>
            <Link key={market.code} href={`/${market.code}/support#livraison`}>{marketNameInLanguage(market, language)}<ArrowUpRight size={16} aria-hidden /></Link>)}
        </div>
      </details>)}
    </main>
    <StoreFooter markets={markets} />
  </>;
}
