import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MasterLanding } from "@/components/landing/master-landing";
import { productName } from "@/components/landing/types";
import { getAdminCampaignPreview } from "@/data/admin-campaign-preview";

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#143f34" };

export async function generateMetadata({ params }: PageProps<"/admin/campaigns/[id]/preview">): Promise<Metadata> {
  const { id } = await params;
  const result = await getAdminCampaignPreview(id);
  return {
    title: result?.product ? productName(result.product) : "Prévisualisation de campagne",
    robots: { index: false, follow: false },
  };
}

export default async function CampaignPreview({ params }: PageProps<"/admin/campaigns/[id]/preview">) {
  const { id } = await params;
  const result = await getAdminCampaignPreview(id);
  if (!result) notFound();
  if ("missingImage" in result) return <main className="container-shell py-10">
    <h1 className="text-2xl font-bold">Ajoutez une photo avant de prévisualiser la campagne</h1>
    <p className="mt-3">La landing peut utiliser une photo de la fiche produit ou une photo de campagne.</p>
    <Link className="text-link mt-4 inline-block" href={`/admin?section=campaigns&id=${encodeURIComponent(id)}`}>Retour à la campagne</Link>
  </main>;
  return <MasterLanding product={result.product} />;
}
