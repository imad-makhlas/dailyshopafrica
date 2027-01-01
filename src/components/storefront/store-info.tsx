import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/storefront/catalog-view";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { marketHomePath, marketNameInLanguage, type Market } from "@/domain/markets";

const pageLabels = { support: "help", contact: "contact", privacy: "privacy", terms: "terms" } as const;

export async function getInfoTitle(page: string) {
  if (!Object.hasOwn(pageLabels, page)) notFound();
  return (await getStorefrontCopy())[pageLabels[page as keyof typeof pageLabels]];
}

const fr = {
  delivery: "Livraison en", paymentDetails: "Les modalités de paiement dépendent de l’offre. Le partenaire les précise lors de la confirmation de votre commande.",
  needHelp: "Besoin d’aide ?", contactLink: "Accéder à la page de contact",
  contactNote: "Pour une commande en cours, utilisez les coordonnées communiquées par le partenaire.", see: "Consultez la page",
  privacyDraft: "Projet de politique à compléter avant l’ouverture.",
  deliveryData: "Données de commande et de livraison",
  deliveryDataDetails: "DailyShop utilise votre nom, votre numéro de téléphone, votre ville et votre adresse, lorsque celle-ci est demandée, pour traiter, confirmer et organiser la livraison de votre commande. Les informations nécessaires peuvent être communiquées aux services chargés de ces opérations.",
  verificationData: "Vérification des demandes",
  verificationDataDetails: "Selon l’offre, votre adresse IP peut être utilisée et communiquée au service de traitement de la commande pour détecter les demandes en double. DailyShop conserve la référence de la demande et son état de traitement.",
  attribution: "Attribution publicitaire",
  attributionDetails: "Si vous cochez la case d’autorisation, DailyShop enregistre les paramètres de campagne. Ils peuvent être communiqués au service qui traite la demande pour identifier la campagne à l’origine de la commande.",
  pending: "Informations à renseigner", privacyPending: "Identité et coordonnées du responsable du traitement, durée de conservation et modalités d’exercice des droits.",
  termsDraft: "Projet de conditions à compléter avant l’ouverture.", confirmation: "Confirmation de votre commande",
  confirmationDetails: "Après réception de votre demande, notre service de confirmation vous contactera au numéro indiqué pour confirmer votre commande et vous préciser les modalités de livraison et de paiement.",
  termsPending: "Identité de l’exploitant, conditions de paiement et de livraison, politique de retour et modalités de règlement des litiges.",
};

const en: typeof fr = {
  delivery: "Delivery in", paymentDetails: "Payment terms depend on the offer. The partner explains them when confirming your order.",
  needHelp: "Need help?", contactLink: "Visit the contact page",
  contactNote: "For an existing order, use the contact details provided by the partner.", see: "See",
  privacyDraft: "Draft privacy policy to be completed before launch.",
  deliveryData: "Order and delivery information",
  deliveryDataDetails: "DailyShop uses your name, phone number, city and address, when requested, to process and confirm your order and arrange delivery. We may share the information needed with the services that handle these steps.",
  verificationData: "Checking requests",
  verificationDataDetails: "Depending on the offer, your IP address may be used and shared with the order processing service to check for duplicate requests. DailyShop keeps the request reference and processing status.",
  attribution: "Advertising attribution",
  attributionDetails: "If you check the consent box, DailyShop saves the campaign parameters. We may share them with the service processing your request to identify which campaign led to the order.",
  pending: "Information to be added", privacyPending: "Data controller identity and contact details, the retention period, and how to exercise your rights.",
  termsDraft: "Draft terms to be completed before launch.", confirmation: "Confirming your order",
  confirmationDetails: "Once we receive your request, our order confirmation team will contact you at the phone number you provided to confirm your order and explain the delivery and payment details.",
  termsPending: "Shop operator identity, payment and delivery terms, the return policy, and how disputes are handled.",
};

const es: typeof fr = {
  delivery: "Envíos en", paymentDetails: "Las condiciones de pago dependen de la oferta. El proveedor te las indica cuando confirma el pedido.",
  needHelp: "¿Necesitas ayuda?", contactLink: "Ir a la página de contacto",
  contactNote: "Para un pedido en curso, usa los datos de contacto que te proporcionó el proveedor.", see: "Consulta la página",
  privacyDraft: "Borrador de política de privacidad pendiente de completar antes de la apertura.",
  deliveryData: "Datos del pedido y de la entrega",
  deliveryDataDetails: "DailyShop usa tu nombre, número de teléfono, ciudad y, cuando se solicita, dirección para tramitar y confirmar tu pedido y organizar la entrega. Podemos compartir los datos necesarios con los servicios que se encargan de estas tareas.",
  verificationData: "Verificación de solicitudes",
  verificationDataDetails: "Según la oferta, tu dirección IP puede utilizarse y compartirse con el servicio que tramita el pedido para detectar solicitudes duplicadas. DailyShop conserva la referencia de la solicitud y el estado de su tramitación.",
  attribution: "Atribución publicitaria",
  attributionDetails: "Si marcas la casilla de autorización, DailyShop guarda los parámetros de la campaña. Podemos compartirlos con el servicio que tramita tu solicitud para identificar la campaña que originó el pedido.",
  pending: "Información pendiente", privacyPending: "Identidad y datos de contacto del responsable del tratamiento, plazo de conservación y cómo ejercer tus derechos.",
  termsDraft: "Borrador de condiciones pendiente de completar antes de la apertura.", confirmation: "Confirmación de tu pedido",
  confirmationDetails: "Cuando recibamos tu solicitud, nuestro equipo de confirmación te contactará al número que indicaste para confirmar tu pedido y explicarte las condiciones de entrega y de pago.",
  termsPending: "Identidad del operador de la tienda, condiciones de pago y entrega, política de devoluciones y procedimiento de resolución de disputas.",
};

const infoCopy = { fr, en, es };

export async function getSupportCopy() {
  return infoCopy[await getStorefrontLanguage()];
}

export async function StoreInfo({ info, market }: { info: string; market?: Market }) {
  const [title, language, t] = await Promise.all([getInfoTitle(info), getStorefrontLanguage(), getStorefrontCopy()]);
  const copy = infoCopy[language];
  return <div className="container-shell content-page">
    <Breadcrumb links={[{ href: marketHomePath(market?.code), label: t.home }]} current={title} />
    <div className="prose-page"><h1>{title}</h1>
      {info === "support" && market && <>
        <section id="livraison"><h2>{copy.delivery} {marketNameInLanguage(market, language)}</h2><p>{market.delivery}</p></section>
        <section id="paiement"><h2>{t.homeSections.payment}</h2><p>{copy.paymentDetails}</p></section>
        <section><h2>{copy.needHelp}</h2><p><Link className="text-link" href={`/${market.code}/contact`}>{copy.contactLink}</Link></p></section>
      </>}
      {info === "contact" && <section><h2>{t.customerService}</h2><p>{copy.contactNote}</p><p>{copy.see} <Link className="text-link" href={market ? `/${market.code}/support` : "/help"}>{t.help}</Link>.</p></section>}
      {info === "privacy" && <>
        <p className="muted">{copy.privacyDraft}</p>
        <section><h2>{copy.deliveryData}</h2><p>{copy.deliveryDataDetails}</p></section>
        <section><h2>{copy.verificationData}</h2><p>{copy.verificationDataDetails}</p></section>
        <section><h2>{copy.attribution}</h2><p>{copy.attributionDetails}</p></section>
        <section><h2>{copy.pending}</h2><p>{copy.privacyPending}</p></section>
      </>}
      {info === "terms" && <>
        <p className="muted">{copy.termsDraft}</p>
        <section><h2>{copy.confirmation}</h2><p>{copy.confirmationDetails}</p></section>
        <section><h2>{copy.pending}</h2><p>{copy.termsPending}</p></section>
      </>}
    </div>
  </div>;
}
