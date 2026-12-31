import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, Download, ExternalLink, Globe2, Handshake, Layers3, LogOut, Megaphone, Package, Plus, ReceiptText, RefreshCw, ShoppingBag, Tags } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { backOfficeEnabled, hasAdminSession } from "@/admin/access";
import { AdminSignIn } from "@/admin/sign-in";
import { signOutAdmin } from "@/admin/session-actions";
import { AdminForm } from "@/admin/form";
import { ProductDelete } from "@/admin/product-delete";
import { AdminRecordList } from "@/admin/search-fields";
import { adminSections, getEditor, type AdminSection } from "@/admin/editor";
import { refreshAdcomboStatuses, updateManualOrder } from "@/admin/order-actions";
import { usesD1 } from "@/data/d1";
import { readManualOrder, readRecentOrders, type OrderStatus } from "@/data/d1-orders";
import { getMarkets } from "@/data/storefront";
import { formatPrice } from "@/domain/markets";
import { manualOrderSource } from "@/domain/order";
import { buttonClass } from "@/components/ui/button";
import type { AdcomboWarning } from "@/integrations/adcombo";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

const sectionIcons = { products: Package, categories: Layers3, markets: Globe2, offers: Tags, providers: Handshake, campaigns: Megaphone, orders: ReceiptText };
const navigationGroups = [
  { label: "Catalogue", sections: ["products", "categories", "markets"] },
  { label: "Ventes", sections: ["offers", "providers", "campaigns", "orders"] },
] as const;
const newRecordTitles: Record<AdminSection, string> = {
  products: "Nouveau produit",
  categories: "Nouvelle catégorie",
  markets: "Nouveau pays",
  offers: "Nouvelle offre",
  providers: "Nouveau partenaire",
  campaigns: "Nouvelle page de campagne",
};
const addRecordLabels: Record<AdminSection, string> = {
  products: "Ajouter un produit",
  categories: "Ajouter une catégorie",
  markets: "Ajouter un pays",
  offers: "Ajouter une offre",
  providers: "Ajouter un partenaire",
  campaigns: "Ajouter une campagne",
};
const recordLabels: Record<AdminSection, [string, string]> = {
  products: ["produit", "produits"],
  categories: ["catégorie", "catégories"],
  markets: ["pays configuré", "pays configurés"],
  offers: ["offre", "offres"],
  providers: ["partenaire", "partenaires"],
  campaigns: ["page de campagne", "pages de campagne"],
};

const adcomboRefreshMessages: Record<string, string> = {
  ok: "Les statuts retournés par AdCombo ont été actualisés.",
  empty: "AdCombo n’a retourné aucun statut pour ces références.",
  "missing-key": "Ajoutez le secret ADCOMBO_API_KEY au Worker.",
  error: "L’actualisation AdCombo a échoué. Réessayez plus tard.",
};
const adcomboWarnings: Record<AdcomboWarning, string> = {
  price: "Prix à vérifier", shipping: "Frais de livraison à vérifier", terms: "Conditions à vérifier", other: "Avertissement AdCombo",
};

async function RecentOrders({ selectedReference, adcomboRefresh }: { selectedReference: string; adcomboRefresh: string }) {
  const reference = z.uuid().safeParse(selectedReference);
  const [orders, markets, selected] = await Promise.all([
    readRecentOrders(), getMarkets(), reference.success ? readManualOrder(reference.data) : null,
  ]);
  const statusLabels: Record<OrderStatus, string> = {
    AWAITING_MANUAL_SUBMISSION: "À transmettre",
    SUBMITTED: "Saisie chez le partenaire",
    CANCELLED: "Annulée",
    ADCOMBO_SENDING: "Envoi en cours ou à vérifier",
    ADCOMBO_UNCERTAIN: "Transmission à vérifier",
    ADCOMBO_DUPLICATE: "Doublon AdCombo",
    ADCOMBO_NOT_SENT: "Non transmise",
    ADCOMBO_REJECTED: "Refusée à l’envoi",
  };
  const hasPending = orders.some(order => order.status === "AWAITING_MANUAL_SUBMISSION");
  const hasAdcombo = orders.some(order => order.adcombo);
  return <section className="admin-panel admin-orders-panel">
    <div className="admin-orders-heading">
      <h3>Dernières commandes</h3>
      {hasAdcombo && <form action={refreshAdcomboStatuses}>
        <button type="submit" className={buttonClass("outline")}><RefreshCw size={15} aria-hidden /> Actualiser les statuts AdCombo</button>
      </form>}
    </div>
    {hasAdcombo && Object.hasOwn(adcomboRefreshMessages, adcomboRefresh) && <p className="admin-orders-feedback" role="status">
      {adcomboRefreshMessages[adcomboRefresh]}
    </p>}
    {hasPending && <form action="/admin/orders/export" method="get" className="admin-orders-export">
      <label className="field">Pays pour l’export
        <select name="country" required>
          {markets.map(market => <option key={market.code} value={market.code}>{market.name}</option>)}
        </select>
      </label>
      <button type="submit" className={buttonClass("outline")}><Download size={16} aria-hidden /> Télécharger le CSV des commandes à transmettre</button>
    </form>}
    {selected && <section className="my-5 rounded-lg border border-[var(--line)] p-4" aria-labelledby="manual-order-title">
      <h3 id="manual-order-title" className="text-base font-semibold">Saisie manuelle CODinAfrica</h3>
      <p className="muted mb-3">Recopiez ces champs dans New Order ou importez le CSV, puis indiquez ici le résultat.</p>
      <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Pays", `${selected.marketName} (${selected.marketCode.toUpperCase()})`],
          ["Nom complet", selected.fullName],
          ["Téléphone", selected.phone],
          ["Ville", selected.city],
          ["Adresse", selected.address],
          ["Order Source", manualOrderSource(selected.reference)],
          ["Produit", selected.productName],
          ["Identifiant de l’offre", selected.externalOfferId || "—"],
          ["Quantité", selected.quantity],
          ["Prix unitaire", formatPrice(selected.unitPrice, { locale: "fr", currency: selected.currency })],
          ["Total", formatPrice(selected.unitPrice * selected.quantity, { locale: "fr", currency: selected.currency })],
        ].map(([label, value]) => <div key={label}><dt className="muted text-sm">{label}</dt><dd className="break-words">{value}</dd></div>)}
      </dl>
      <form action={updateManualOrder} className="mt-4 flex flex-wrap items-end gap-3">
        <input type="hidden" name="reference" value={selected.reference} />
        <label className="field">Référence CODinAfrica (facultative)
          <input name="externalOrderId" maxLength={250} />
        </label>
        <button className={buttonClass()} type="submit" name="status" value="SUBMITTED">Marquer comme saisie</button>
        <button className={buttonClass("outline")} type="submit" name="status" value="CANCELLED">Annuler la demande</button>
      </form>
      <p className="muted mt-2 text-sm">Les coordonnées sont retirées de l’admin après l’une de ces actions.</p>
    </section>}
    {!orders.length && <p className="muted mt-3">Aucune commande enregistrée.</p>}
    {orders.length > 0 && <div className="admin-orders-scroll" role="region" aria-label="Tableau des commandes" tabIndex={0}><table className="admin-orders" role="table">
      <thead role="rowgroup"><tr role="row"><th scope="col">Référence</th><th scope="col">Produit</th><th scope="col">Pays</th><th scope="col">Quantité</th><th scope="col">Total</th><th scope="col">État</th><th scope="col">Réf. partenaire</th><th scope="col">Date</th><th scope="col">Action</th></tr></thead>
      <tbody role="rowgroup">{orders.map(({ reference, productName, market, quantity, unitPrice, currency, status, externalOrderId, createdAt, adcombo }) => <tr key={reference} role="row">
        <td className="admin-order-reference" role="cell" data-label="Référence">{reference}</td>
        <td className="admin-order-product" role="cell">{productName}</td>
        <td role="cell" data-label="Pays">{market.name}</td>
        <td role="cell" data-label="Quantité">{quantity}{adcombo?.gifts ? ` + ${adcombo.gifts} offert(s)` : ""}</td>
        <td role="cell" data-label="Total">{formatPrice(unitPrice * quantity + (adcombo?.shipping ?? 0), { ...market, currency })}</td>
        <td role="cell" data-label="État"><span className="admin-order-status" data-status={status}>
          {adcombo && status === "SUBMITTED" ? (adcombo.queued ? "En file chez AdCombo" : "Transmise à AdCombo") : statusLabels[status]}
        </span>
          {adcombo?.status && <div className="muted">Lead · {adcombo.status}</div>}
          {adcombo?.buyout && <div className="muted">Commission · {adcombo.buyout}</div>}
          {adcombo?.payout !== undefined && <div className="muted">Montant indiqué · {adcombo.payout} {adcombo.currency}</div>}
          {adcombo?.warnings?.map((warning) => <div className="muted" key={warning}>{adcomboWarnings[warning]}</div>)}
        </td><td role="cell" data-label="Réf. partenaire">{externalOrderId ?? "—"}</td>
        <td role="cell" data-label="Date">{new Intl.DateTimeFormat("fr", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" }).format(createdAt)} UTC</td>
        <td className="admin-order-actions" role="cell">
          {status === "AWAITING_MANUAL_SUBMISSION" && <Link className="text-link"
            href={`/admin?section=orders&id=${reference}`}>Ouvrir</Link>}
        </td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  await connection();
  if (!backOfficeEnabled()) notFound();
  if (!(await hasAdminSession())) return <AdminSignIn />;
  const query = await searchParams;
  const section = typeof query.section === "string" && Object.hasOwn(adminSections, query.section)
    ? query.section as keyof typeof adminSections : "products";
  const id = typeof query.id === "string" ? query.id : "";
  const catalogEnabled = usesD1();
  const editor = catalogEnabled && section !== "orders" ? await getEditor(section as AdminSection, id) : undefined;
  const selected = editor?.records.find(({ value }) => value === id);
  const dependency = editor?.missingDependency;
  const DependencyIcon = dependency ? sectionIcons[dependency.section] : Package;
  const sectionUrl = `/admin?section=${section}`;
  const SectionIcon = sectionIcons[section];

  return <div className="admin-shell" lang="fr">
    <aside className="admin-sidebar">
      <Link href="/admin" className="admin-brand"><ShoppingBag size={19} aria-hidden /><span>DailyShop Africa</span></Link>
      {catalogEnabled && <nav className="admin-nav" aria-label="Sections d’administration">
        {navigationGroups.map(({ label, sections }) => <div className="admin-nav-group" key={label}>
          <p>{label}</p>
          {sections.map((key) => {
            const Icon = sectionIcons[key];
            return <Link key={key} href={`/admin?section=${key}`} aria-current={key === section ? "page" : undefined}>
              <Icon size={17} aria-hidden /><span>{adminSections[key]}</span>
            </Link>;
          })}
        </div>)}
      </nav>}
      <form action={signOutAdmin} className="admin-signout">
        <button type="submit" aria-label="Se déconnecter"><LogOut size={17} aria-hidden /><span>Se déconnecter</span></button>
      </form>
    </aside>

    <main className="admin-main">
      <header className="admin-topbar">
        <div className="admin-breadcrumb"><h1>Administration</h1><ChevronRight size={14} aria-hidden /><span>{adminSections[section]}</span></div>
        <Link className="admin-store-link" href="/"><span>Voir la boutique</span><ExternalLink size={15} aria-hidden /></Link>
      </header>
      <div className="admin-workspace">
        <div className="admin-section-heading">
          <div className="admin-section-title">
            <span className="admin-section-icon"><SectionIcon size={23} aria-hidden /></span>
            <div>
              <h2>{adminSections[section]}</h2>
              {editor && section !== "orders" && <p>{editor.records.length} {recordLabels[section][editor.records.length === 1 ? 0 : 1]}</p>}
            </div>
          </div>
          {selected && !dependency && section !== "orders" && <Link className={buttonClass("outline")} href={sectionUrl}>
            <Plus size={16} aria-hidden /> {addRecordLabels[section]}
          </Link>}
        </div>

        {!catalogEnabled && <div className="admin-panel admin-empty"><span className="admin-empty-icon"><Package size={25} aria-hidden /></span>
          <h3>Catalogue indisponible</h3><p>L’administration du catalogue nécessite la liaison Cloudflare D1.</p>
        </div>}
        {catalogEnabled && section === "orders" && <RecentOrders selectedReference={id} adcomboRefresh={typeof query.adcombo === "string" ? query.adcombo : ""} />}
        {section === "products" && query.deleted === "1" && <p className="admin-orders-feedback" role="status">Produit supprimé.</p>}
        {dependency && <section className="admin-panel admin-empty">
          <span className="admin-empty-icon"><DependencyIcon size={26} strokeWidth={1.6} aria-hidden /></span>
          <h3>{dependency.title}</h3>
          <p>{dependency.message}</p>
          <Link className={buttonClass()} href={`/admin?section=${dependency.section}`}>{dependency.action} <ArrowRight size={16} aria-hidden /></Link>
        </section>}
        {editor && !dependency && <div className="admin-grid">
          <AdminRecordList key={section} records={editor.records} sectionUrl={sectionUrl} sectionLabel={adminSections[section]}
            selected={selected?.value} showCode={section === "markets"}
            searchLabel={section === "markets" ? "Rechercher un pays configuré" : "Rechercher dans la liste"} />
          <section className="admin-panel admin-editor">
            <div className="admin-panel-heading"><h3>{selected?.label ?? newRecordTitles[section as AdminSection]}</h3></div>
            {editor.adcomboBlockers && <div className="mx-6 mt-5 rounded-lg border border-[var(--admin-accent-line)] bg-[var(--admin-accent)] px-4 py-3 text-sm">
              <p className="font-semibold">Commande en ligne · AdCombo</p>
              {editor.adcomboBlockers.length
                ? <ul className="mt-1 list-disc space-y-1 pl-5">{editor.adcomboBlockers.map(message => <li key={message}>{message}</li>)}</ul>
                : <p className="mt-1">Le formulaire de commande est activé pour cette offre.</p>}
            </div>}
            <AdminForm key={`${section}:${id}`} section={section} recordId={selected?.value} fields={editor.fields}
              countryOptions={editor.countryOptions} />
            {editor.previewHref && <div className="flex flex-wrap gap-3 px-6 pb-6">
              <Link className={buttonClass("outline")} href={editor.previewHref} target="_blank" rel="noopener">
                <ExternalLink size={16} aria-hidden /> Prévisualiser la landing V2
              </Link>
              {editor.publicHref && <Link className={buttonClass("outline")} href={editor.publicHref} target="_blank" rel="noopener">
                <ExternalLink size={16} aria-hidden /> Voir la page publiée
              </Link>}
            </div>}
            {section === "products" && selected && <ProductDelete key={selected.value} slug={selected.value} name={selected.label} />}
          </section>
        </div>}
      </div>
    </main>
  </div>;
}
