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
  if (offer.provider === "ADCOMBO" && offer.adcomboApi && parseAdcomboOfferId(offer.externalId)
    && checkoutEnvironment()?.ADCOMBO_LIVE_ENABLED === "1" && adcomboApiKey()) return "adcombo";
}
