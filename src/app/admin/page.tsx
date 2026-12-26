import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { canAccessAdmin } from "@/admin/access";
import { AdminForm } from "@/admin/form";
import { adminSections, getEditor, type AdminSection } from "@/admin/editor";
import { getDb, usesMongo } from "@/data/db";
import { formatPrice } from "@/domain/markets";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

async function RecentOrders() {
  const orders = await getDb().order.findMany({
    take: 50, orderBy: { createdAt: "desc" }, include: { offer: { include: { market: true, product: true } } },
  });
  return <section>
    <h2>Dernières simulations</h2>
    {!orders.length && <p className="muted mt-3">Aucune simulation enregistrée.</p>}
    {orders.length > 0 && <div className="overflow-x-auto"><table className="admin-orders">
      <thead><tr><th>Référence</th><th>Produit</th><th>Pays</th><th>Quantité</th><th>Total</th><th>État</th><th>Date</th></tr></thead>
      <tbody>{orders.map(({ reference, offer, quantity, unitPrice, currency, status, createdAt }) => <tr key={reference}>
        <td>{reference}</td><td>{offer.product.name}</td><td>{offer.market.name}</td><td>{quantity}</td>
        <td>{formatPrice(unitPrice * quantity, { ...offer.market, currency })}</td>
        <td>{status === "MOCK_ACCEPTED" ? "Simulation acceptée" : status}</td><td>{new Intl.DateTimeFormat("fr", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" }).format(createdAt)} UTC</td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  if (!canAccessAdmin((await headers()).get("authorization"))) notFound();
  const query = await searchParams;
  const section = typeof query.section === "string" && Object.hasOwn(adminSections, query.section)
    ? query.section as keyof typeof adminSections : "products";
  const id = typeof query.id === "string" ? query.id : "";
  const editor = usesMongo() && section !== "orders" ? await getEditor(section as AdminSection, id) : undefined;
  return <main className="container-shell content-page">
    <p className="eyebrow">DailyShop Africa</p><h1>Administration</h1>
    {!usesMongo() ? <p className="muted">Le catalogue de démonstration est en lecture seule. Activez MongoDB pour gérer le catalogue et les simulations.</p> : <>
      <nav className="admin-nav" aria-label="Sections d’administration">
        {Object.entries(adminSections).map(([key, name]) => <Link key={key} href={`/admin?section=${key}`} aria-current={key === section ? "page" : undefined}>{name}</Link>)}
      </nav>
      {section === "orders" && <RecentOrders />}
      {editor && <div className="admin-grid">
        <nav aria-label={`Liste des éléments, ${adminSections[section]}`} className="admin-records">
          <Link href={`/admin?section=${section}`} aria-current={!id ? "page" : undefined}>Ajouter</Link>
          {editor.records.map(({ value, label }) => <Link key={value} aria-current={value === id ? "page" : undefined} href={`/admin?section=${section}&id=${encodeURIComponent(value)}`}>{label}</Link>)}
        </nav>
        <section><h2>{adminSections[section]}</h2>
          {editor.missingDependency ? <p className="muted">{editor.missingDependency}</p> :
            <AdminForm key={`${section}:${id}`} section={section} fields={editor.fields} />}
        </section>
      </div>}
    </>}
  </main>;
}
