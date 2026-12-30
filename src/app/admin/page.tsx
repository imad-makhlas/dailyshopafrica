import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, Globe2, Handshake, Layers3, LogOut, Megaphone, Package, Plus, ReceiptText, ShoppingBag, Tags } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { backOfficeEnabled, hasAdminSession } from "@/admin/access";
import { AdminSignIn } from "@/admin/sign-in";
import { signOutAdmin } from "@/admin/session-actions";
import { AdminForm } from "@/admin/form";
import { adminSections, getEditor, type AdminSection } from "@/admin/editor";
import { refreshAdcomboStatuses, removeSimulatedOrder, updateManualOrder } from "@/admin/order-actions";
import { usesD1 } from "@/data/d1";
import { readManualOrder, readRecentOrders, type OrderStatus } from "@/data/d1-orders";
import { getMarkets } from "@/data/storefront";
import { formatPrice } from "@/domain/markets";
import { manualOrderSource } from "@/domain/order";
import { buttonClass } from "@/components/ui/button";
import type { AdcomboWarning } from "@/integrations/adcombo";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

const sectionIcons = { products: Package, categories: Layers3, markets: Globe2, offers: Tags, providers: Handshake, campaigns: Megaphone, orders: ReceiptText };
const newRecordTitles: Record<AdminSection, string> = {
  products: "Nouveau produit",
  categories: "Nouvelle catégorie",
  markets: "Nouveau pays",
  offers: "Nouvelle offre",
  providers: "Nouveau partenaire",
  campaigns: "Nouvelle page de campagne",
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
    MOCK_ACCEPTED: "Simulation acceptée",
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
  const simulation = reference.success
    ? orders.find(order => order.reference === reference.data && order.status === "MOCK_ACCEPTED")
    : undefined;
  return <section className="admin-panel admin-orders-panel">
    <h2>Dernières commandes</h2>
    <p className="muted mt-2 text-sm">Ouvrez une demande « À transmettre » pour voir ses coordonnées. Le CSV contient uniquement les demandes à transmettre.</p>
    {hasAdcombo && <form action={refreshAdcomboStatuses} className="my-4">
      <button type="submit" className={buttonClass("outline")}>Actualiser les statuts AdCombo</button>
      {Object.hasOwn(adcomboRefreshMessages, adcomboRefresh) && <p className="muted mt-2 text-sm" role="status">
        {adcomboRefreshMessages[adcomboRefresh]}
      </p>}
    </form>}
    {hasPending && <form action="/admin/orders/export" method="get" className="my-4 flex flex-wrap items-end gap-3">
      <label className="field">Pays pour l’export
        <select name="country" required>
          {markets.map(market => <option key={market.code} value={market.code}>{market.name}</option>)}
        </select>
      </label>
      <button type="submit" className={buttonClass()}>Télécharger le CSV des commandes à transmettre</button>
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
    {simulation && <section className="my-5 rounded-lg border border-[var(--line)] p-4" aria-labelledby="remove-simulation-title">
      <h3 id="remove-simulation-title" className="text-base font-semibold">Supprimer cette simulation ?</h3>
      <p className="muted my-2 break-all">{simulation.productName} · {simulation.reference}</p>
      <form action={removeSimulatedOrder} className="mt-3 flex flex-wrap gap-3">
        <input type="hidden" name="reference" value={simulation.reference} />
        <button type="submit" className={`${buttonClass()} admin-delete-button`}>Supprimer la simulation</button>
        <Link className={buttonClass("outline")} href="/admin?section=orders">Retour à la liste</Link>
      </form>
    </section>}
    {!orders.length && <p className="muted mt-3">Aucune commande enregistrée.</p>}
    {orders.length > 0 && <div className="overflow-x-auto"><table className="admin-orders">
      <thead><tr><th>Référence</th><th>Produit</th><th>Pays</th><th>Quantité</th><th>Total</th><th>État</th><th>Réf. partenaire</th><th>Date</th><th>Action</th></tr></thead>
      <tbody>{orders.map(({ reference, productName, market, quantity, unitPrice, currency, status, externalOrderId, createdAt, adcombo }) => <tr key={reference}>
        <td>{reference}</td><td>{productName}</td><td>{market.name}</td><td>{quantity}</td>
        <td>{formatPrice(unitPrice * quantity, { ...market, currency })}</td>
        <td>{adcombo && status === "SUBMITTED" ? (adcombo.queued ? "En file chez AdCombo" : "Transmise à AdCombo") : statusLabels[status]}
          {adcombo?.status && <div className="muted">Lead · {adcombo.status}</div>}
          {adcombo?.buyout && <div className="muted">Commission · {adcombo.buyout}</div>}
          {adcombo?.payout !== undefined && <div className="muted">Montant indiqué · {adcombo.payout} {adcombo.currency}</div>}
          {adcombo?.warnings?.map((warning) => <div className="muted" key={warning}>{adcomboWarnings[warning]}</div>)}
        </td><td>{externalOrderId ?? "—"}</td>
        <td>{new Intl.DateTimeFormat("fr", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" }).format(createdAt)} UTC</td>
        <td>
          {status === "AWAITING_MANUAL_SUBMISSION" && <Link className="text-link"
            href={`/admin?section=orders&id=${reference}`}>Ouvrir</Link>}
          {status === "MOCK_ACCEPTED" && <Link className="text-link admin-delete-link"
            href={`/admin?section=orders&id=${reference}#remove-simulation-title`}>Supprimer</Link>}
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

  return <div className="admin-shell" lang="fr">
    <aside className="admin-sidebar">
      <Link href="/admin" className="admin-brand"><ShoppingBag size={19} aria-hidden /><span>DailyShop Africa</span></Link>
      {catalogEnabled && <nav className="admin-nav" aria-label="Sections d’administration">
        {(Object.keys(adminSections) as (keyof typeof adminSections)[]).map((key) => {
          const Icon = sectionIcons[key];
          return <Link key={key} href={`/admin?section=${key}`} aria-current={key === section ? "page" : undefined}>
            <Icon size={17} aria-hidden /><span>{adminSections[key]}</span>
          </Link>;
        })}
      </nav>}
      <form action={signOutAdmin} className="admin-signout">
        <button type="submit"><LogOut size={17} aria-hidden /> Se déconnecter</button>
      </form>
    </aside>

    <main className="admin-main">
      <header className="admin-topbar"><h1>Administration</h1><ChevronRight size={14} aria-hidden /><span>{adminSections[section]}</span></header>
      <div className="admin-workspace">
        <div className="admin-section-heading">
          <div>
            <h2>{adminSections[section]}</h2>
            {editor && <p>{editor.records.length} {section === "products"
              ? (editor.records.length === 1 ? "produit" : "produits")
              : (editor.records.length === 1 ? "élément" : "éléments")}</p>}
          </div>
          {selected && !dependency && <Link className={buttonClass()} href={sectionUrl}><Plus size={16} aria-hidden /> Ajouter</Link>}
        </div>

        {!catalogEnabled && <div className="admin-panel admin-empty"><span className="admin-empty-icon"><Package size={25} aria-hidden /></span>
          <h3>Catalogue de démonstration</h3><p>Utilisez la prévisualisation Cloudflare avec D1 pour gérer le catalogue et les simulations.</p>
        </div>}
        {catalogEnabled && section === "orders" && <RecentOrders selectedReference={id} adcomboRefresh={typeof query.adcombo === "string" ? query.adcombo : ""} />}
        {dependency && <section className="admin-panel admin-empty">
          <span className="admin-empty-icon"><DependencyIcon size={26} strokeWidth={1.6} aria-hidden /></span>
          <h3>{dependency.title}</h3>
          <p>{dependency.message}</p>
          <Link className={buttonClass()} href={`/admin?section=${dependency.section}`}>{dependency.action} <ArrowRight size={16} aria-hidden /></Link>
        </section>}
        {editor && !dependency && <div className="admin-grid">
          <section className="admin-panel admin-records">
            <div className="admin-panel-heading"><h3>Liste</h3></div>
            {editor.records.length ? <nav aria-label={`Liste des éléments, ${adminSections[section]}`}>
              {editor.records.map(({ value, label }) => <Link key={value}
                href={`${sectionUrl}&id=${encodeURIComponent(value)}`} aria-current={value === selected?.value ? "page" : undefined}>
                <span>{label}</span><ChevronRight size={14} aria-hidden />
              </Link>)}
            </nav> : <p>Aucun élément enregistré.</p>}
          </section>
          <section className="admin-panel admin-editor">
            <div className="admin-panel-heading"><h3>{selected?.label ?? newRecordTitles[section as AdminSection]}</h3></div>
            <AdminForm key={`${section}:${id}`} section={section} recordId={selected?.value} fields={editor.fields}
              countryOptions={editor.countryOptions} />
          </section>
        </div>}
      </div>
    </main>
  </div>;
}
