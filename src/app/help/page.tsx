import Link from "next/link";
import { ArrowUpRight, Heart, PackageOpen, Plus, Search, Truck, Wallet } from "lucide-react";
import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { noIndex } from "@/domain/seo";
import styles from "@/components/storefront/mobile-store-home.module.css";

export async function generateMetadata() {
  return { title: (await getStorefrontCopy()).mobileHome.help, robots: noIndex };
}

export default async function Help() {
  const [markets, categories, t, language] = await Promise.all([
    getMarkets(), getMarketCategories(), getStorefrontCopy(), getStorefrontLanguage(),
  ]);
  const en = language === "en";
  const questions = [
    { icon: Search, title: en ? "How do I find a product?" : "Comment trouver un produit ?",
      answer: en ? "Search by name or open a category. Use the sliders next to search to narrow the results or sort by price."
        : "Recherchez un nom ou ouvrez une catégorie. Touchez les curseurs à droite de la recherche pour choisir un prix maximum ou trier les résultats.",
      href: "/products", link: t.mobileHome.browse },
    { icon: Truck, title: en ? "Where can I get delivery?" : "Où puis-je me faire livrer ?",
      answer: en ? "Use the country menu at the top to see offers in your area. Check the delivery information for your country below."
        : "Choisissez votre pays en haut de la page pour voir les offres disponibles. Consultez ci-dessous les modalités de livraison par pays." },
    { icon: Wallet, title: en ? "How do I pay?" : "Quels sont les moyens de paiement ?",
      answer: en ? "Payment options depend on the offer and the partner. Check the product page before ordering. Preview forms never take payment."
        : "Les moyens de paiement dépendent de l’offre et du partenaire. Vérifiez les conditions sur la fiche produit. Les formulaires en aperçu ne demandent aucun paiement." },
    { icon: Heart, title: en ? "Where are my favorites?" : "Où retrouver mes favoris ?",
      answer: en ? "Tap the heart on a photo to save it in this browser. Tap it again to remove the item. Clearing site data also clears your favorites."
        : "Touchez le cœur d’une photo pour enregistrer un article dans ce navigateur. Touchez-le à nouveau pour le retirer. Effacer les données du site supprime aussi vos favoris.",
      href: "/favorites", link: t.mobileHome.myFavorites },
    { icon: PackageOpen, title: en ? "Who handles my order?" : "Qui s’occupe de ma commande ?",
      answer: en ? "The partner offering the product handles confirmation and delivery. For an existing order, use the contact details on your confirmation. A preview creates no real order."
        : "Le partenaire qui propose l’article assure la confirmation et la livraison. Pour une commande en cours, utilisez les coordonnées reçues à la confirmation. Un aperçu ne crée aucune commande réelle." },
  ];
  return <>
    <StoreHeader categories={categories} />
    <main id="contenu" className={styles.helpPage}>
      <h1>{en ? "Need help?" : "Besoin d’aide ?"}</h1>
      {questions.map(({ icon: Icon, title, answer, href, link }) => <details key={title} name="help">
        <summary><Icon size={19} aria-hidden /><span>{title}</span><Plus size={19} aria-hidden /></summary>
        <div><p>{answer}</p>
          {href && <Link href={href}>{link}<ArrowUpRight size={16} aria-hidden /></Link>}
          {Icon === Truck && markets.map(market =>
            <Link key={market.code} href={`/${market.code}/support#livraison`}>{market.name}<ArrowUpRight size={16} aria-hidden /></Link>)}
        </div>
      </details>)}
    </main>
    <StoreFooter markets={markets} />
  </>;
}
