import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { localDemoEnabled, usesD1 } from "@/data/d1";
import type { Listing } from "@/domain/catalog";
import { isManualCodinafrica, parseAdcomboOfferId, type CheckoutMode } from "@/domain/order";

function checkoutEnvironment() {
  try {
    return getCloudflareContext().env as CloudflareEnv & {
      ADCOMBO_API_KEY?: string; ADCOMBO_LIVE_ENABLED?: string; LOCAL_CHECKOUT_PREVIEW?: string;
    };
  } catch {
    return undefined;
  }
}

export function adcomboApiKey() {
  return checkoutEnvironment()?.ADCOMBO_API_KEY?.trim() || undefined;
}

export function adcomboCheckoutBlockers(offer: Pick<Listing["offer"], "adcomboApi" | "externalId">) {
  return [
    !offer.adcomboApi && "Cochez « Autoriser l’envoi par l’API AdCombo pour cette offre » et enregistrez.",
    !parseAdcomboOfferId(offer.externalId) && "Renseignez l’identifiant numérique de l’offre AdCombo.",
    !adcomboApiKey() && "Ajoutez le secret ADCOMBO_API_KEY au Worker Cloudflare.",
    checkoutEnvironment()?.ADCOMBO_LIVE_ENABLED !== "1" && "Définissez ADCOMBO_LIVE_ENABLED sur 1 dans les variables du Worker Cloudflare.",
  ].filter((message): message is string => typeof message === "string");
}

export async function checkoutPreviewEnabled() {
  if (localDemoEnabled()) return true;
  if (checkoutEnvironment()?.LOCAL_CHECKOUT_PREVIEW !== "1") return false;
  const host = (await headers()).get("host") ?? "";
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
}

export async function checkoutMode(offer: Listing["offer"]): Promise<CheckoutMode | undefined> {
  if (await checkoutPreviewEnabled()) return "simulation";
  if (!usesD1()) return;
  if (isManualCodinafrica(offer)) return "codinafrica";
  if (offer.provider === "ADCOMBO" && adcomboCheckoutBlockers(offer).length === 0) return "adcombo";
}
