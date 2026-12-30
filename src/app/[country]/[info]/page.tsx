import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/storefront/catalog-view";
import { requireMarket } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { marketHomePath } from "@/domain/markets";
import { noIndex } from "@/domain/seo";

const pageLabels = { support: "help", contact: "contact", privacy: "privacy", terms: "terms" } as const;

async function getTitle(page: string) {
  if (!Object.hasOwn(pageLabels, page)) notFound();
  return (await getStorefrontCopy())[pageLabels[page as keyof typeof pageLabels]];
}

const fr = {
  delivery: "Livraison en", cashOnDelivery: "Le paiement à la réception est simulé. Aucun moyen de paiement n’est demandé.",
  needHelp: "Besoin d’aide ?", contactLink: "Accéder à la page de contact",
  contactNote: "Coordonnées et horaires à renseigner avant l’ouverture de la boutique.", see: "Consultez la page", demoDetails: "pour le fonctionnement de la démonstration.",
  privacyDraft: "Projet de politique à compléter avant l’ouverture.", mockData: "Données de démonstration",
  mockDataDetails: "Les coordonnées saisies servent uniquement à valider le formulaire et ne sont pas enregistrées dans les commandes simulées. Utilisez des données fictives.",
  deliveryData: "Demandes de livraison CODinAfrica",
  deliveryDataDetails: "Pour une offre CODinAfrica ouverte à la commande, DailyShop conserve votre nom, votre téléphone, votre ville et votre adresse dans son espace d’administration afin de les transmettre à CODinAfrica. Les coordonnées sont retirées de la liste de traitement après transmission ou annulation.",
  adcomboData: "Demandes via AdCombo",
  adcomboDataDetails: "Pour une offre AdCombo ouverte à la commande, DailyShop transmet votre nom, téléphone, ville et adresse IP à AdCombo pour traiter la demande et vérifier les doublons. Votre dossier DailyShop conserve la référence et l’état de la transmission.",
  attribution: "Attribution publicitaire",
  attributionDetails: "Si vous cochez la case d’autorisation, DailyShop enregistre les paramètres de campagne et les transmet à AdCombo pour les demandes liées à ses offres.",
  pending: "Informations à renseigner", privacyPending: "Identité et coordonnées du responsable du traitement, durée de conservation et modalités d’exercice des droits.",
  termsDraft: "Projet de conditions à compléter avant l’ouverture.", status: "Statut de la boutique",
  statusDetails: "Les formulaires marqués comme aperçu simulent une commande. Pour une offre ouverte à la commande, DailyShop transmet votre demande au partenaire indiqué sur le formulaire. Ce partenaire assure la confirmation et communique les modalités de livraison et de paiement.",
  termsPending: "Identité de l’exploitant, conditions de paiement et de livraison, politique de retour et modalités de règlement des litiges.",
};

const en: typeof fr = {
  delivery: "Delivery in", cashOnDelivery: "Cash on delivery is simulated. No payment method is requested.",
  needHelp: "Need help?", contactLink: "Visit the contact page",
  contactNote: "Contact details and opening hours will be added before the shop launches.", see: "See", demoDetails: "for details about the demo.",
  privacyDraft: "Draft privacy policy to be completed before launch.", mockData: "Demo data",
  mockDataDetails: "Contact details are used only to validate the form and are not stored with simulated orders. Please use fictional details.",
  deliveryData: "CODinAfrica delivery requests",
  deliveryDataDetails: "When a CODinAfrica offer accepts orders, DailyShop stores your name, phone number, city and address in its administration area to pass them to CODinAfrica. Contact details are removed from the processing queue after handoff or cancellation.",
  adcomboData: "AdCombo requests",
  adcomboDataDetails: "When an AdCombo offer accepts orders, DailyShop sends your name, phone number, city and IP address to AdCombo to process the request and check for duplicates. DailyShop keeps the request reference and submission status.",
  attribution: "Advertising attribution",
  attributionDetails: "If you check the consent box, DailyShop saves the campaign parameters and passes them to AdCombo for requests on its offers.",
  pending: "Information to be added", privacyPending: "Data controller identity and contact details, the retention period, and how to exercise your rights.",
  termsDraft: "Draft terms to be completed before launch.", status: "Shop status",
  statusDetails: "Forms marked as previews simulate an order. For offers that accept orders, DailyShop passes your request to the partner identified on the form. The partner confirms your request and explains the delivery and payment terms.",
  termsPending: "Shop operator identity, payment and delivery terms, the return policy, and how disputes are handled.",
};

export async function generateMetadata({ params }: PageProps<"/[country]/[info]">): Promise<Metadata> {
  const { country, info } = await params;
  return { title: await getTitle(info), alternates: { canonical: `/${country}/${info}` }, robots: noIndex };
}

export default async function InfoPage({ params }: PageProps<"/[country]/[info]">) {
  const { country, info } = await params;
  const [title, market, language, t] = await Promise.all([getTitle(info), requireMarket(country), getStorefrontLanguage(), getStorefrontCopy()]);
  const copy = language === "en" ? en : fr;
  const base = `/${country}`;
  return <div className="container-shell content-page">
    <Breadcrumb links={[{ href: marketHomePath(country), label: t.home }]} current={title} />
    <div className="prose-page"><h1>{title}</h1>
      {info === "support" && <>
        <section id="livraison"><h2>{copy.delivery} {market.name}</h2><p>{market.delivery}</p></section>
        <section id="paiement"><h2>{t.homeSections.cashOnDelivery}</h2><p>{copy.cashOnDelivery}</p></section>
        <section><h2>{copy.needHelp}</h2><p><Link className="text-link" href={base + "/contact"}>{copy.contactLink}</Link></p></section>
      </>}
      {info === "contact" && <section><h2>{t.customerService}</h2><p>{copy.contactNote}</p><p>{copy.see} <Link className="text-link" href={base + "/support"}>{t.help}</Link> {copy.demoDetails}</p></section>}
      {info === "privacy" && <>
        <p className="muted">{copy.privacyDraft}</p>
        <section><h2>{copy.mockData}</h2><p>{copy.mockDataDetails}</p></section>
        <section><h2>{copy.deliveryData}</h2><p>{copy.deliveryDataDetails}</p></section>
        <section><h2>{copy.adcomboData}</h2><p>{copy.adcomboDataDetails}</p></section>
        <section><h2>{copy.attribution}</h2><p>{copy.attributionDetails}</p></section>
        <section><h2>{copy.pending}</h2><p>{copy.privacyPending}</p></section>
      </>}
      {info === "terms" && <>
        <p className="muted">{copy.termsDraft}</p>
        <section><h2>{copy.status}</h2><p>{copy.statusDetails}</p></section>
        <section><h2>{copy.pending}</h2><p>{copy.termsPending}</p></section>
      </>}
    </div>
  </div>;
}
