import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { testAdmin } from "../playwright.d1.config";

test("D1 powers catalog search, authorized edits and simulated checkout", async ({ page, baseURL }) => {
  const anonymousAdmin = await fetch(new URL("/admin", baseURL));
  expect(anonymousAdmin.status).toBe(200);
  expect(anonymousAdmin.headers.get("www-authenticate")).toBeNull();
  expect(await anonymousAdmin.text()).toContain("Connexion à l’administration");
  expect((await fetch(new URL("/tg/products", baseURL))).status).toBe(404);

  await page.goto("/ci/products?q=savon+ambre");
  await expect(page.getByText("1 produit", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Distributeur de savon Ambré" })).toBeVisible();

  await page.goto("/admin");
  await page.getByLabel("Identifiant").fill(testAdmin.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
  await page.goto("/admin?section=offers");
  const offerHref = await page.getByRole("link", { name: "Casque sans fil Studio · CI" }).getAttribute("href");
  if (!offerHref) throw new Error("Missing demo offer.");
  const offerId = new URL(offerHref, baseURL).searchParams.get("id");
  await page.goto(offerHref);
  const price = page.getByLabel("Prix en unité minimale");
  const original = await price.inputValue();
  const updated = original === "25000" ? "25100" : "25000";
  await price.fill(updated);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
  await page.goto("/ci/products/casque-studio");
  await expect(page.locator(".detail-price")).toContainText(`${new Intl.NumberFormat("fr-CI").format(Number(updated))} FCFA`);
  await page.goto(offerHref);
  await price.fill(original);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");

  await page.goto("/ci/landing/casque-studio?utm_source=integration");
  await page.getByLabel("Nom fictif").fill("Client Démo");
  await page.getByLabel("Téléphone fictif").fill("0100000000");
  await page.getByLabel("Ville").fill("Abidjan");
  await page.getByLabel(/Autoriser l’enregistrement/).check();
  await page.getByRole("button", { name: "Confirmer la simulation" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulation terminée.");
  const reference = new URL(page.url()).searchParams.get("ref");
  if (!reference || !/^[a-f0-9-]{36}$/i.test(reference)) throw new Error("Missing checkout reference.");
  const [result] = JSON.parse(execFileSync(process.execPath, [
    "node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", "--env", "local", "--local",
    "--persist-to", ".wrangler/d1-test-state", "--json", "--command", `SELECT * FROM orders WHERE reference = '${reference}'`,
  ], { encoding: "utf8", timeout: 20000 }));
  const [order] = result.results;
  expect(order).toMatchObject({ status: "MOCK_ACCEPTED", offerId, attribution: '{"utm_source":"integration"}' });
  expect(order).not.toHaveProperty("phone");
  await page.goto("/admin?section=orders");
  await expect(page.getByRole("cell", { name: reference })).toBeVisible();

  const slug = `photo-test-${randomUUID().slice(0, 8)}`;
  const name = `Produit ${slug}`;
  await page.goto("/admin?section=products");
  await page.getByLabel("Slug", { exact: true }).fill(slug);
  await page.getByLabel("Nom", { exact: true }).fill(name);
  await page.locator('select[name="categorySlug"]').selectOption("tech");
  await page.getByLabel("Description", { exact: true }).fill("Produit dédié au test D1.");
  await page.getByLabel("Publié", { exact: true }).check();
  await page.getByLabel("Choisir des photos").setInputFiles("public/images/casque-studio.webp");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");

  await page.goto("/admin?section=offers");
  await page.locator('select[name="marketCode"]').selectOption("ci");
  await page.locator('select[name="productSlug"]').selectOption(slug);
  await page.locator('select[name="providerKey"]').selectOption("CODINAFRICA");
  await page.getByLabel("Identifiant externe").fill(slug);
  await page.getByLabel("Prix en unité minimale").fill("10000");
  await page.getByLabel("Offre disponible").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
  await page.goto(`/ci/products/${slug}`);
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  const photo = await page.getByRole("img", { name, exact: true }).first().getAttribute("src");
  if (!photo) throw new Error("Missing uploaded product photo.");
  expect(photo).toMatch(/^\/media\/products\/[a-f0-9]{64}\.webp$/);
  const image = await page.request.get(photo);
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toBe("image/webp");

  await page.goto("/admin?section=orders");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("heading", { name: "Connexion à l’administration" })).toBeVisible();
});
