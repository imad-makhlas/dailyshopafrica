import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

test("MongoDB powers catalog search, authorized edits and simulated checkout", async ({ page, playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL });
  try {
    expect((await anonymous.get("/admin")).status()).toBe(401);
    expect((await anonymous.get("/tg/products")).status()).toBe(404);
  } finally {
    await anonymous.dispose();
  }

  await page.goto("/ci/products?q=savon+ambre");
  await expect(page.getByText("1 produit", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Distributeur de savon Ambré" })).toBeVisible();

  const database = new PrismaClient({ datasourceUrl: process.env.MONGO_TEST_URL });
  try {
    const offer = await database.offer.findUniqueOrThrow({
      where: { marketCode_productSlug: { marketCode: "ci", productSlug: "casque-studio" } },
    });
    try {
      await page.goto(`/admin?section=offers&id=${offer.id}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
      await page.getByLabel("Prix en unité minimale").fill(String(offer.price + 100));
      await page.getByRole("button", { name: "Enregistrer" }).click();
      await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
      await page.goto("/ci/products/casque-studio");
      await expect(page.locator(".detail-price")).toContainText("25 000 FCFA");
    } finally {
      await database.offer.update({ where: { id: offer.id }, data: { price: offer.price } });
    }

    await page.goto("/ci/landing/casque-studio?utm_source=integration");
    await page.getByLabel("Nom fictif").fill("Client Démo");
    await page.getByLabel("Téléphone fictif").fill("0100000000");
    await page.getByLabel("Ville").fill("Abidjan");
    await page.getByLabel(/Autoriser l’enregistrement/).check();
    await page.getByRole("button", { name: "Confirmer la simulation" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulation terminée.");
    const reference = new URL(page.url()).searchParams.get("ref")!;
    const order = await database.order.findUniqueOrThrow({ where: { reference } });
    expect(order).toMatchObject({ status: "MOCK_ACCEPTED", offerId: offer.id, attribution: { utm_source: "integration" } });
    expect(order).not.toHaveProperty("phone");
    await page.goto("/admin?section=orders");
    await expect(page.getByRole("cell", { name: reference })).toBeVisible();
  } finally {
    await database.$disconnect();
  }
});
