import { PrismaClient } from "@prisma/client";
import { demoCategories, demoListings, demoCampaigns } from "../src/data/demo";
import { normalizeSearch, providerKeys } from "../src/domain/catalog";
import { demoMarket, upcomingMarkets } from "../src/domain/markets";

const db = new PrismaClient();

async function seed() {
  await db.$transaction(async (tx) => {
    await tx.market.upsert({ where: { code: demoMarket.code }, update: {}, create: { ...demoMarket, active: true } });
    for (const market of upcomingMarkets) {
      const create = { ...demoMarket, ...market, locale: `fr-${market.code.toUpperCase()}`, active: false };
      await tx.market.upsert({ where: { code: market.code }, update: {}, create });
    }
    for (const key of providerKeys) {
      await tx.affiliateProvider.upsert({ where: { key }, update: {}, create: { key, label: key, enabled: true } });
    }
    for (const category of demoCategories) {
      await tx.category.upsert({ where: { slug: category.slug }, update: {}, create: category });
    }
    for (const [position, { product, offer, price, popular, isNew, campaignSlug }] of demoListings.entries()) {
      const { media, ...fields } = product;
      await tx.product.upsert({
        where: { slug: product.slug },
        update: {},
        create: { ...fields, published: true, media, searchText: normalizeSearch(`${product.name} ${product.description}`) },
      });
      const savedOffer = await tx.offer.upsert({
        where: { marketCode_productSlug: { marketCode: demoMarket.code, productSlug: product.slug } },
        update: {},
        create: {
          id: offer.id, productSlug: product.slug, marketCode: demoMarket.code, providerKey: offer.provider,
          externalId: offer.externalId, price, popular, isNew, position, active: true,
        },
      });
      if (campaignSlug) {
        await tx.landingPage.upsert({
          where: { offerId: savedOffer.id },
          update: {},
          create: { offerId: savedOffer.id, marketCode: demoMarket.code, slug: campaignSlug, config: demoCampaigns[campaignSlug], published: true },
        });
      }
    }
  });
}

seed().finally(() => db.$disconnect()).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
