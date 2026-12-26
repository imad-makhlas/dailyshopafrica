import "server-only";
import type { ProviderKey } from "@/domain/catalog";

type ConversionInput = { reference: string; externalOfferId: string; market: string; quantity: number };
type MockResult = { status: "MOCK_ACCEPTED" };

interface AffiliateAdapter {
  simulate(input: ConversionInput): MockResult;
}

const mockAdapter: AffiliateAdapter = {
  simulate: () => ({ status: "MOCK_ACCEPTED" }),
};

const adapters: Record<ProviderKey, AffiliateAdapter> = {
  CODINAFRICA: mockAdapter,
  ADCOMBO: mockAdapter,
  CLICKDEALER: mockAdapter,
  GOOGLE_SHEETS: mockAdapter,
  REST: mockAdapter,
  TRACKING_LINK: mockAdapter,
};

export function simulateConversion(provider: ProviderKey, input: ConversionInput) {
  return adapters[provider].simulate(input);
}
