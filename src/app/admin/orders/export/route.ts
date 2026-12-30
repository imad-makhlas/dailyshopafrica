import { hasAdminSession } from "@/admin/access";
import { usesD1 } from "@/data/d1";
import { readManualOrdersForExport } from "@/data/d1-orders";
import { manualOrderSource } from "@/domain/order";

function csvCell(value: string | number) {
  const text = String(value).replace(/\r\n|\r|\n/g, " ");
  const safe = /^[\s\uFEFF]*[=+\-@]/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function GET(request: Request) {
  if (!usesD1() || !(await hasAdminSession())) return new Response(null, { status: 404 });
  const country = new URL(request.url).searchParams.get("country");
  if (!country || !/^[a-z]{2}$/.test(country)) return new Response("Pays requis", { status: 400 });

  const orders = await readManualOrdersForExport(country);
  const headings = ["Référence DailyShop", "Pays", "Nom complet", "Téléphone", "Ville", "Adresse", "Source de commande",
    "Produit", "Identifiant offre", "Quantité", "Prix unitaire", "Total", "Devise"];
  const rows = orders.map(order => [
    order.reference, order.marketCode.toUpperCase(), order.fullName, order.phone.replace(/[^\d]/g, ""),
    order.city, order.address, manualOrderSource(order.reference), order.productName, order.externalOfferId,
    order.quantity, order.unitPrice, order.unitPrice * order.quantity, order.currency,
  ]);
  const csv = [headings, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
  return new Response("\uFEFF" + csv + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="commandes-codinafrica-${country}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
