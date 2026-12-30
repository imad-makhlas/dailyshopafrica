import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { testAdmin } from "../playwright.d1.config";
import { productPalette } from "../src/domain/product-theme";

function executeLocalD1(statement: string) {
  return JSON.parse(execFileSync(process.execPath, [
    "node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", "--env", "local", "--local",
    "--persist-to", ".wrangler/d1-test-state", "--json", "--command", statement,
  ], { encoding: "utf8", timeout: 20000 }));
}

test("the country selector prefills Colombia and saves it as an inactive market", async ({ page }) => {
  const markets = "/admin?section=markets";
  const [before] = executeLocalD1("SELECT code FROM markets WHERE code = 'co'");
  expect(before.results).toEqual([]);

  try {
    await page.goto(markets);
    await page.getByLabel("Identifiant").fill(testAdmin.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
    await page.goto(markets);

    const country = page.getByLabel("Pays ou territoire");
    await expect(country.locator("option[value='ci']")).toHaveCount(0);
    await country.selectOption("co");
    await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("Colombie");
    await expect(page.getByLabel("Paramètre régional")).toHaveValue("es-CO");
    await expect(page.getByLabel("Devise ISO")).toHaveValue("COP");
    await expect(page.getByLabel("Pays actif")).not.toBeChecked();
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(/section=markets&id=co$/);
    await expect(page.getByLabel("Code pays")).toHaveValue("co");
    expect((await page.request.get("/co/products")).status()).toBe(404);

    await page.getByLabel("Conditions de livraison").fill("Délais et zones selon l’offre.");
    await page.getByLabel("Pays actif").check();
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
    expect((await page.request.get("/co/products")).status()).toBe(200);
  } finally {
    executeLocalD1("DELETE FROM markets WHERE code = 'co'");
  }
});

test("a first offer can create its country directly from the offer editor", async ({ page }) => {
  const [before] = executeLocalD1("SELECT code FROM markets WHERE code = 'co'");
  expect(before.results).toEqual([]);

  try {
    await page.goto("/admin?section=offers");
    await page.getByLabel("Identifiant").fill(testAdmin.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
    await page.goto("/admin?section=offers");

    await page.getByRole("combobox", { name: "Pays", exact: true }).selectOption({ label: "Colombie (CO)" });
    await page.getByRole("combobox", { name: "Produit", exact: true }).selectOption("gourde-isotherme");
    await page.getByRole("combobox", { name: "Partenaire", exact: true }).selectOption("ADCOMBO");
    await page.getByLabel("Identifiant externe", { exact: true }).fill("12345");
    await page.getByLabel("Prix en unité minimale").fill("1000");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");

    const [{ results }] = executeLocalD1(`
      SELECT m.code, m.name, m.locale, m.currency, m.active AS marketActive, o.providerKey, o.externalId, o.adcomboApi
      FROM markets m JOIN offers o ON o.marketCode = m.code
      WHERE m.code = 'co' AND o.productSlug = 'gourde-isotherme'
    `);
    expect(results).toEqual([{
      code: "co", name: "Colombie", locale: "es-CO", currency: "COP", marketActive: 0,
      providerKey: "ADCOMBO", externalId: "12345", adcomboApi: 0,
    }]);
    expect((await page.request.get("/co/products")).status()).toBe(404);
  } finally {
    executeLocalD1("DELETE FROM offers WHERE marketCode = 'co' AND productSlug = 'gourde-isotherme'; DELETE FROM markets WHERE code = 'co'");
  }
});

test("manual CODinAfrica orders remain private, exportable and removable from the queue", async ({ page, baseURL }) => {
  const exportPath = "/admin/orders/export?country=ci";
  expect((await page.request.get(exportPath)).status()).toBe(404);
  await page.goto("/ci/landing/casque-studio");
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  const [activation] = executeLocalD1(
    "UPDATE offers SET manualFulfillment = 1 WHERE marketCode = 'ci' AND productSlug = 'casque-studio' RETURNING price",
  );
  try {
    await page.goto("/ci/landing/casque-studio");
    const jsonLd = page.locator('script[type="application/ld+json"]');
    await expect(jsonLd).toHaveCount(1);
    expect(JSON.parse((await jsonLd.textContent()) ?? "")).toMatchObject({
      "@type": "Product",
      name: "Casque sans fil Studio",
      offers: {
        "@type": "Offer", price: Number(activation.results[0].price), priceCurrency: "XOF",
        url: "https://dailyshopafrica.store/ci/landing/casque-studio",
      },
    });
    await page.getByLabel("Nom complet").fill("Client Test Manuel");
    await page.getByLabel("Téléphone", { exact: true }).fill("0100000000");
    await page.getByLabel("Ville").fill("Abidjan");
    await page.getByLabel("Adresse de livraison").fill("Adresse fictive à Abidjan");
    await page.getByRole("button", { name: "Envoyer la commande" }).click();
    await expect(page.getByRole("heading", { name: "Demande reçue" })).toBeVisible();
    await expect(page.getByText("Client Test Manuel")).toHaveCount(0);
    const reference = new URL(page.url()).searchParams.get("ref");
    if (!reference || !/^[a-f0-9-]{36}$/i.test(reference)) throw new Error("Missing checkout reference.");

    await page.goto("/admin");
    await page.getByLabel("Identifiant").fill(testAdmin.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
    await page.goto(`/admin?section=orders&id=${reference}`);
    const detail = page.getByRole("region", { name: "Saisie manuelle CODinAfrica" });
    await expect(detail.getByText("Adresse fictive à Abidjan")).toBeVisible();
    await expect(detail.getByText("Prix unitaire", { exact: true })).toBeVisible();
    await expect(page.getByRole("row", { name: new RegExp(reference) }).getByRole("link", { name: "Supprimer" })).toHaveCount(0);
    const csv = await page.request.get(exportPath);
    expect(csv.ok()).toBeTruthy();
    expect(csv.headers()["cache-control"]).toBe("private, no-store");
    expect(await csv.text()).toContain('"Client Test Manuel","0100000000","Abidjan"');
    expect(await (await page.request.get("/admin/orders/export?country=bf")).text()).not.toContain(reference);

    await detail.getByLabel("Référence CODinAfrica").fill("TEST-IMPORT-01");
    await detail.getByRole("button", { name: "Marquer comme saisie" }).click();
    await expect(page.getByRole("row", { name: new RegExp(reference) })).toContainText("TEST-IMPORT-01");
    expect(await (await page.request.get(exportPath)).text()).not.toContain(reference);
    await page.goto(new URL(`/admin?section=orders&id=${reference}`, baseURL).href);
    await expect(detail).toHaveCount(0);
    const [result] = executeLocalD1(`SELECT * FROM orderDeliveryDetails WHERE reference = '${reference}'`);
    expect(result.results).toEqual([]);
  } finally {
    executeLocalD1("UPDATE offers SET manualFulfillment = 0 WHERE marketCode = 'ci' AND productSlug = 'casque-studio'");
  }
});

test("an administrator deletes a simulated order after confirmation", async ({ page }) => {
  await page.goto("/ci/products/cabas-en-toile");
  await page.getByLabel("Nom complet").fill("Client Test Simulation");
  await page.getByLabel("Téléphone", { exact: true }).fill("0100000000");
  await page.getByLabel("Ville").fill("Abidjan");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Aperçu terminé." })).toBeVisible();
  const reference = new URL(page.url()).searchParams.get("ref");
  if (!reference || !/^[a-f0-9-]{36}$/i.test(reference)) throw new Error("Missing checkout reference.");

  await page.goto("/admin?section=orders");
  await page.getByLabel("Identifiant").fill(testAdmin.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
  await page.goto("/admin?section=orders");

  const row = page.getByRole("row", { name: new RegExp(reference) });
  await expect(row).toContainText("Simulation acceptée");
  await row.getByRole("link", { name: "Supprimer", exact: true }).click();
  const confirmation = page.getByRole("region", { name: "Supprimer cette simulation ?" });
  await expect(confirmation).toContainText(reference);
  await confirmation.getByRole("link", { name: "Retour à la liste" }).click();
  await expect(row).toBeVisible();
  await row.getByRole("link", { name: "Supprimer", exact: true }).click();
  await confirmation.getByRole("button", { name: "Supprimer la simulation" }).click();
  await expect(row).toHaveCount(0);
  const [result] = executeLocalD1(`SELECT reference FROM orders WHERE reference = '${reference}'`);
  expect(result.results).toEqual([]);
});

test("an AdCombo offer remains simulated when the Worker live flag is off", async ({ page }) => {
  const offer = "marketCode = 'ci' AND productSlug = 'gourde-isotherme' AND providerKey = 'ADCOMBO'";
  const [{ results: [original] }] = executeLocalD1(`SELECT externalId, adcomboApi FROM offers WHERE ${offer}`);
  if (!original) throw new Error("Missing AdCombo offer.");
  executeLocalD1(`UPDATE offers SET externalId = '12345', adcomboApi = 1 WHERE ${offer}`);
  try {
    await page.goto("/ci/checkout/gourde-isotherme?click_id=test-click");
    await expect(page.getByText("Formulaire en aperçu.", { exact: false })).toBeVisible();
    await page.getByLabel("Nom complet").fill("Fiction Client");
    await page.getByLabel("Téléphone", { exact: true }).fill("0100000000");
    await page.getByLabel("Ville").fill("Abidjan");
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Aperçu terminé." })).toBeVisible();
    const reference = new URL(page.url()).searchParams.get("ref");
    if (!reference || !/^[a-f0-9-]{36}$/i.test(reference)) throw new Error("Missing checkout reference.");
    const [result] = executeLocalD1(`SELECT * FROM orders WHERE reference = '${reference}'`);
    expect(result.results[0]).toMatchObject({
      status: "MOCK_ACCEPTED", externalOrderId: null, affiliateDetails: null, attribution: null,
    });
  } finally {
    const escapedId = String(original.externalId).replaceAll("'", "''");
    executeLocalD1(`UPDATE offers SET externalId = '${escapedId}', adcomboApi = ${Number(original.adcomboApi)} WHERE ${offer}`);
  }
});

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
  await page.getByLabel("Nom complet").fill("Client Démo");
  await page.getByLabel("Téléphone", { exact: true }).fill("0100000000");
  await page.getByLabel("Ville").fill("Abidjan");
  await page.getByLabel(/Autoriser l’enregistrement/).check();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aperçu terminé.");
  const reference = new URL(page.url()).searchParams.get("ref");
  if (!reference || !/^[a-f0-9-]{36}$/i.test(reference)) throw new Error("Missing checkout reference.");
  const [result] = executeLocalD1(`SELECT * FROM orders WHERE reference = '${reference}'`);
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
  await expect(page.getByRole("heading", { name, level: 1, exact: true })).toBeVisible();
  const photo = await page.getByRole("img", { name, exact: true }).first().getAttribute("src");
  if (!photo) throw new Error("Missing uploaded product photo.");
  const photoUrl = new URL(photo, page.url());
  expect(photoUrl.origin).toBe(new URL(page.url()).origin);
  expect(photoUrl.pathname).toMatch(/^\/media\/products\/[a-f0-9]{64}\.webp$/);
  const image = await page.request.get(photo);
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toBe("image/webp");
  await expect(page.locator('article[data-layout="STANDARD"]')).toHaveCSS("background-color", "rgb(255, 255, 255)");

  const campaignSlug = `studio-${randomUUID().slice(0, 8)}`;
  await page.goto("/admin?section=campaigns");
  await page.locator('select[name="offerId"]').selectOption({ label: "Casque sans fil Studio · CI" });
  await page.getByLabel("Slug de campagne").fill(campaignSlug);
  await page.getByLabel("Titre", { exact: true }).fill("Un angle de campagne inédit");
  await page.getByLabel("Texte d’introduction").fill("Une présentation dédiée à cette offre.");
  await page.getByLabel("Texte du bouton").fill("Découvrir l’offre Studio");
  await page.getByLabel("Choisir des photos").setInputFiles("public/images/lampe-aura.webp");
  await page.getByLabel("Avantages propres à la campagne").fill("Présentation spécifique");
  await page.getByText("Couleurs de la campagne", { exact: true }).click();
  await page.getByLabel("Fond", { exact: true }).fill("#ead9cf");
  await page.getByLabel("Publiée", { exact: true }).check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
  await page.goto(`/ci/landing/${campaignSlug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Un angle de campagne inédit");
  await expect(page.getByRole("link", { name: "Découvrir l’offre Studio" })).toHaveAttribute("href", "#commande");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await expect(page.getByText("Présentation spécifique")).toBeVisible();
  const campaignArticle = page.locator("article[data-layout]");
  await expect(campaignArticle).toHaveCSS("background-color", "rgb(234, 217, 207)");
  const [{ results: [{ color }] }] = executeLocalD1(`SELECT json_extract(config, '$.media[0].photoColor') AS color FROM campaigns WHERE slug = '${campaignSlug}'`);
  expect(color).toMatch(/^#[a-f0-9]{6}$/i);
  const button = productPalette("tech", color).button;
  await expect(campaignArticle).toHaveCSS("--product-button", button);

  executeLocalD1(`UPDATE campaigns SET config = json_remove(config, '$.media[0].photoColor') WHERE slug = '${campaignSlug}'`);
  await page.reload();
  await expect.poll(async () => {
    const sampled = await campaignArticle.evaluate((article) => getComputedStyle(article).getPropertyValue("--product-button").trim());
    const deltas = [1, 3, 5].map((index) => Math.abs(parseInt(sampled.slice(index, index + 2), 16) - parseInt(button.slice(index, index + 2), 16)));
    return Math.max(...deltas);
  }).toBeLessThanOrEqual(8);
  await expect(campaignArticle).toHaveCSS("background-color", "rgb(234, 217, 207)");
  await page.goto("/ci/landing/casque-studio");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Faites place à votre musique.");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://dailyshopafrica.store/ci/landing/casque-studio");
  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const sitemapXml = await sitemap.text();
  expect(sitemapXml).toContain("<loc>https://dailyshopafrica.store/ci/landing/casque-studio</loc>");
  expect(sitemapXml).not.toContain("<loc>https://dailyshopafrica.store/ci</loc>");
  expect(sitemapXml).not.toContain("<loc>https://dailyshopafrica.store/ci/products/casque-studio</loc>");
  expect(sitemapXml).not.toContain(`/ci/landing/${campaignSlug}</loc>`);
  await page.goto("/ci/products?q=casque+studio");
  await expect(page.getByText("1 produit", { exact: true })).toBeVisible();
  await page.goto("/ci/products/casque-studio?utm_source=integration");
  await expect(page).toHaveURL(/\/ci\/landing\/casque-studio\?utm_source=integration$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Faites place à votre musique.");

  await page.goto("/admin?section=orders");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("heading", { name: "Connexion à l’administration" })).toBeVisible();
});
