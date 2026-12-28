import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/storefront/catalog-view";
import { requireMarket } from "@/data/storefront";
import { noIndex } from "@/domain/seo";

const titles = {
  support: "Aide & livraison",
  contact: "Contact",
  privacy: "Confidentialité",
  terms: "Conditions générales",
} as const;

function getTitle(page: string) {
  if (!Object.hasOwn(titles, page)) notFound();
  return titles[page as keyof typeof titles];
}

export async function generateMetadata({ params }: PageProps<"/[country]/[info]">): Promise<Metadata> {
  const { country, info } = await params;
  return { title: getTitle(info), alternates: { canonical: `/${country}/${info}` }, robots: noIndex };
}

export default async function InfoPage({ params }: PageProps<"/[country]/[info]">) {
  const { country, info } = await params;
  const title = getTitle(info);
  const market = await requireMarket(country);
  const base = `/${country}`;
  return <div className="container-shell content-page">
    <Breadcrumb links={[{ href: base, label: "Accueil" }]} current={title} />
    <div className="prose-page"><h1>{title}</h1>
      {info === "support" && <>
        <section id="livraison"><h2>Livraison en {market.name}</h2><p>{market.delivery}</p></section>
        <section id="paiement"><h2>Paiement à la livraison</h2><p>Le paiement à la réception est simulé. Aucun moyen de paiement n’est demandé.</p></section>
        <section><h2>Besoin d’aide ?</h2><p><Link className="text-link" href={base + "/contact"}>Accéder à la page de contact</Link></p></section>
      </>}
      {info === "contact" && <section><h2>Service client</h2><p>Coordonnées et horaires à renseigner avant l’ouverture de la boutique.</p><p>Consultez la page <Link className="text-link" href={base + "/support"}>Aide & livraison</Link> pour le fonctionnement de la démonstration.</p></section>}
      {info === "privacy" && <>
        <p className="muted">Projet de politique à compléter avant l’ouverture.</p>
        <section><h2>Données de démonstration</h2><p>Les coordonnées saisies servent uniquement à valider le formulaire et ne sont pas enregistrées dans les commandes simulées. Utilisez des données fictives.</p></section>
        <section><h2>Attribution publicitaire</h2><p>Dans la démonstration avec base de données, les paramètres de campagne sont enregistrés avec la simulation seulement si vous cochez la case d’autorisation. Aucun pixel publicitaire n’est chargé.</p></section>
        <section><h2>Informations à renseigner</h2><p>Identité et coordonnées du responsable du traitement, durée de conservation et modalités d’exercice des droits.</p></section>
      </>}
      {info === "terms" && <>
        <p className="muted">Projet de conditions à compléter avant l’ouverture.</p>
        <section><h2>Statut de la boutique</h2><p>Le catalogue et les tarifs sont présentés à titre de démonstration. Les formulaires simulent une commande.</p></section>
        <section><h2>Informations à renseigner</h2><p>Identité de l’exploitant, conditions de paiement et de livraison, politique de retour et modalités de règlement des litiges.</p></section>
      </>}
    </div>
  </div>;
}
