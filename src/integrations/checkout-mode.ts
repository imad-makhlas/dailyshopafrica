import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { localDemoEnabled, usesD1 } from "@/data/d1";
import type { Listing } from "@/domain/catalog";
import { isManualCodinafrica, parseAdcomboOfferId, type CheckoutMode } from "@/domain/order";

function adcomboEnvironment() {
  try {
    return getCloudflareContext().env as CloudflareEnv & {
      ADCOMBO_API_KEY?: string; ADCOMBO_LIVE_ENABLED?: string;
    };
  } catch {
    return undefined;
  }
}

export function adcomboApiKey() {
  return adcomboEnvironment()?.ADCOMBO_API_KEY?.trim() || undefined;
}

export function checkoutMode(offer: Listing["offer"]): CheckoutMode | undefined {
  if (localDemoEnabled()) return "simulation";
  if (!usesD1()) return;
  if (isManualCodinafrica(offer)) return "codinafrica";
  if (offer.provider === "ADCOMBO" && offer.adcomboApi && parseAdcomboOfferId(offer.externalId)
    && adcomboEnvironment()?.ADCOMBO_LIVE_ENABLED === "1" && adcomboApiKey()) return "adcombo";
}
