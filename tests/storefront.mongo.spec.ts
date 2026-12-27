import { expect, test } from "@playwright/test";
import { MongoClient } from "mongodb";

test("MongoDB powers catalog search, authorized edits and simulated checkout", async ({ page, baseURL }) => {
  const anonymousAdmin = await fetch(new URL("/admin", baseURL));
  expect(anonymousAdmin.status).toBe(200);
  expect(anonymousAdmin.headers.get("www-authenticate")).toBeNull();
  expect(await anonymousAdmin.text()).toContain("Connexion à l’administration");
  expect((await fetch(new URL("/tg/products", baseURL))).status).toBe(404);

  await page.goto("/ci/products?q=savon+ambre");
  await expect(page.getByText("1 produit", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Distributeur de savon Ambré" })).toBeVisible();

  const client = new MongoClient(process.env.MONGO_TEST_URL!);
  const database = client.db();
  const offers = database.collection<{ _id: string; price: number; marketCode: string; productSlug: string }>("Offer");
  try {
    const offer = await offers.findOne({ marketCode: "ci", productSlug: "casque-studio" });
    if (!offer) throw new Error("Seed the demo catalogue in the test database before running this test.");
    try {
      await page.goto("/admin");
      await page.getByLabel("Identifiant").fill(process.env.ADMIN_USERNAME!);
      await page.getByLabel("Mot de passe", { exact: true }).fill(process.env.ADMIN_PASSWORD!);
      await page.getByRole("button", { name: "Se connecter" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
      await page.goto(`/admin?section=offers&id=${offer._id}`);
      await page.getByLabel("Prix en unité minimale").fill(String(offer.price + 100));
      await page.getByRole("button", { name: "Enregistrer" }).click();
      await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
      await page.goto("/ci/products/casque-studio");
      await expect(page.locator(".detail-price")).toContainText("25 000 FCFA");
    } finally {
      await offers.updateOne({ _id: offer._id }, { $set: { price: offer.price } });
    }

    await page.goto("/ci/landing/casque-studio?utm_source=integration");
    await page.getByLabel("Nom fictif").fill("Client Démo");
    await page.getByLabel("Téléphone fictif").fill("0100000000");
    await page.getByLabel("Ville").fill("Abidjan");
    await page.getByLabel(/Autoriser l’enregistrement/).check();
    await page.getByRole("button", { name: "Confirmer la simulation" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulation terminée.");
    const reference = new URL(page.url()).searchParams.get("ref")!;
    const order = await database.collection<{ _id: string }>("Order").findOne({ _id: reference });
    expect(order).toMatchObject({ status: "MOCK_ACCEPTED", offerId: offer._id, attribution: { utm_source: "integration" } });
    expect(order).not.toHaveProperty("phone");
    await page.goto("/admin?section=orders");
    await expect(page.getByRole("cell", { name: reference })).toBeVisible();
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page.getByRole("heading", { name: "Connexion à l’administration" })).toBeVisible();
  } finally {
    await client.close();
  }
});
