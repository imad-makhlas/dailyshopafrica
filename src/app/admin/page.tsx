import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, Globe2, Handshake, Layers3, LogOut, Megaphone, Package, Plus, ReceiptText, ShoppingBag, Tags } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { backOfficeEnabled, hasAdminSession } from "@/admin/access";
import { AdminSignIn } from "@/admin/sign-in";
import { signOutAdmin } from "@/admin/session-actions";
import { AdminForm } from "@/admin/form";
import { adminSections, getEditor, type AdminSection } from "@/admin/editor";
import { usesD1 } from "@/data/d1";
import { readRecentOrders } from "@/data/d1-orders";
import { formatPrice } from "@/domain/markets";
import { buttonClass } from "@/components/ui/button";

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

async function RecentOrders() {
  const orders = await readRecentOrders();
  return <section className="admin-panel admin-orders-panel">
    <h2>Dernières simulations</h2>
    {!orders.length && <p className="muted mt-3">Aucune simulation enregistrée.</p>}
    {orders.length > 0 && <div className="overflow-x-auto"><table className="admin-orders">
      <thead><tr><th>Référence</th><th>Produit</th><th>Pays</th><th>Quantité</th><th>Total</th><th>État</th><th>Date</th></tr></thead>
      <tbody>{orders.map(({ reference, productName, market, quantity, unitPrice, currency, status, createdAt }) => <tr key={reference}>
        <td>{reference}</td><td>{productName}</td><td>{market.name}</td><td>{quantity}</td>
        <td>{formatPrice(unitPrice * quantity, { ...market, currency })}</td>
        <td>{status === "MOCK_ACCEPTED" ? "Simulation acceptée" : status}</td><td>{new Intl.DateTimeFormat("fr", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" }).format(createdAt)} UTC</td>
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
        {catalogEnabled && section === "orders" && <RecentOrders />}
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
            <AdminForm key={`${section}:${id}`} section={section} recordId={selected?.value} fields={editor.fields} />
          </section>
        </div>}
      </div>
    </main>
  </div>;
}
