import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { buttonClass } from "@/components/ui/button";
import { usesD1 } from "@/data/d1";
import { readOrderInMarket } from "@/data/d1-orders";
import { getStorefrontCopy } from "@/data/storefront-language";
import { checkoutPreviewEnabled } from "@/integrations/checkout-mode";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getStorefrontCopy()).product.orderHeading, robots: { index: false, follow: false } };
}

export default async function Confirmation({ params, searchParams }: PageProps<"/[country]/confirmation">) {
  const [{ country }, query] = await Promise.all([params, searchParams]);
  const reference = z.uuid().safeParse(query.ref);
  if (!reference.success) notFound();
  const saved = usesD1() ? await readOrderInMarket(reference.data, country) : undefined;
  if (!saved && !(await checkoutPreviewEnabled())) notFound();
  const { order } = await getStorefrontCopy();
  const confirmation = saved ? {
    AWAITING_MANUAL_SUBMISSION: { title: order.received, detail: order.awaitingTransfer },
    SUBMITTED: { title: order.submitted, detail: saved.provider === "ADCOMBO" ? order.adcomboConfirmation : order.confirmationPending },
    CANCELLED: { title: order.cancelled, detail: order.cancelledDetail },
    ADCOMBO_SENDING: { title: order.adcomboVerificationTitle, detail: order.adcomboVerification },
    ADCOMBO_UNCERTAIN: { title: order.adcomboVerificationTitle, detail: order.adcomboVerification },
    ADCOMBO_DUPLICATE: { title: order.adcomboDuplicateTitle, detail: order.adcomboDuplicate },
    ADCOMBO_NOT_SENT: { title: order.adcomboFailedTitle, detail: order.adcomboUnavailable },
    ADCOMBO_REJECTED: { title: order.adcomboFailedTitle, detail: order.adcomboFailed },
  }[saved.status] : { title: order.done, detail: order.noOrder };
  if (!confirmation) notFound();
  return <div className="container-shell content-page">
    <h1>{confirmation.title}</h1>
    <p className="muted">{confirmation.detail}</p>
    <p className="my-4 break-all">{order.reference} {reference.data}</p>
    <Link className={buttonClass()} href={`/${country}/products`}>{order.back}</Link>
  </div>;
}
