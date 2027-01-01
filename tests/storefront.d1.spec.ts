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

test("Spanish preference translates the storefront, checkout and confirmation", async ({ page }) => {
  const spanishHome = await page.request.get("/", { headers: { "Accept-Language": "fr;q=0.5, es-CO;q=0.9" } });
  expect(await spanishHome.text()).toContain('<html lang="es"');

  await page.goto("/");
  await page.locator(".store-preference-language summary").click();
  await page.getByRole("button", { name: "Español", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.goto("/products");
  await expect(page.getByRole("heading", { name: "Todos los productos", exact: true })).toBeVisible();

  const offer = "marketCode = 'ci' AND productSlug = 'cabas-en-toile'";
  executeLocalD1(`UPDATE offers SET manualFulfillment = 1 WHERE ${offer}`);
  let reference: string | undefined;
  try {
    await page.goto("/ci/checkout/cabas-en-toile");
    await expect(page.getByRole("heading", { name: "Tu pedido", exact: true })).toBeVisible();
    const formReference = await page.locator('input[name="reference"]').inputValue();
    if (!/^[a-f0-9-]{36}$/i.test(formReference)) throw new Error("Missing checkout reference.");
    reference = formReference;
    await page.getByLabel("Nombre completo", { exact: true }).fill("Cliente de Prueba");
    await page.getByLabel("Teléfono", { exact: true }).fill("0100000000");
    await page.getByLabel("Ciudad", { exact: true }).fill("Abidjan");
    await page.getByLabel("Dirección de entrega", { exact: true }).fill("Dirección de prueba");
    await page.getByRole("button", { name: "Enviar pedido", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Solicitud recibida" })).toBeVisible();
  } finally {
    if (reference) executeLocalD1(`DELETE FROM orders WHERE reference = '${reference}'`);
    executeLocalD1(`UPDATE offers SET manualFulfillment = 0 WHERE ${offer}`);
  }

  await page.goto("/ci/privacy");
  await expect(page.getByRole("heading", { name: "Privacidad", level: 1 })).toBeVisible();
});

test("market languages follow the visitor across the storefront and respect an explicit choice", async ({ page }) => {
  const [existing] = executeLocalD1("SELECT code FROM markets WHERE code IN ('co', 'gb')");
  expect(existing.results).toEqual([]);
  executeLocalD1(`
    INSERT INTO markets (code, name, locale, currency, delivery, active)
    VALUES ('co', 'Colombie', 'es-CO', 'COP', 'Envío de prueba', 1),
           ('gb', 'Royaume-Uni', 'en-GB', 'GBP', 'Test delivery', 1)
  `);
  try {
    const englishHome = await page.request.get("/", { headers: { "Accept-Language": "en-GB,fr;q=0.8" } });
    expect(await englishHome.text()).toContain('<html lang="en"');
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await page.locator(".store-preference:not(.store-preference-language) summary").click();
    await page.getByRole("link", { name: "Colombie", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByRole("heading", { name: "Todos los productos", exact: true })).toBeVisible();
    await expect(page.locator(".store-preference:not(.store-preference-language) summary")).toContainText("Colombia");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");

    await page.locator(".header-nav").getByRole("link", { name: "Favoritos" }).click();
    await expect(page.getByRole("heading", { name: "Mis favoritos", exact: true })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    const footer = page.getByRole("contentinfo");
    await footer.getByRole("button", { name: "Ayuda y contacto", exact: true }).click();
    const service = page.getByRole("dialog", { name: "Atención al cliente", exact: true });
    await expect(service.getByRole("link", { name: "Centro de ayuda" })).toHaveAttribute("href", "/help");
    await expect(service.getByRole("link", { name: "Contáctanos" })).toHaveAttribute("href", "/info/contact");
    await page.keyboard.press("Escape");
    const information = footer.getByRole("navigation", { name: "Información", exact: true });
    await expect(information.getByRole("link")).toHaveCount(2);
    await expect(information.getByRole("link", { name: "Privacidad" })).toHaveAttribute("href", "/info/privacy");
    await expect(information.getByRole("link", { name: "Términos y condiciones" })).toHaveAttribute("href", "/info/terms");
    await information.getByRole("link", { name: "Privacidad" }).click();
    await expect(page).toHaveURL("/info/privacy");
    await expect(page.getByRole("heading", { name: "Privacidad", exact: true })).toBeVisible();
    await page.goto("/gb/products");
    await expect(page.getByRole("heading", { name: "All products", exact: true })).toBeVisible();
    await page.goto("/ci/products");
    await expect(page.getByRole("heading", { name: "Tous les produits", exact: true })).toBeVisible();

    await page.locator(".store-preference-language summary").click();
    await page.getByRole("button", { name: "English", exact: true }).click();
    await page.goto("/co/products");
    await page.reload();
    await expect(page.getByRole("heading", { name: "Todos los productos", exact: true })).toBeVisible();
    await page.locator(".store-preference-language summary").click();
    await page.getByRole("button", { name: "English", exact: true }).click();
    await expect(page.getByRole("heading", { name: "All products", exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "All products", exact: true })).toBeVisible();
  } finally {
    executeLocalD1("DELETE FROM markets WHERE code IN ('co', 'gb')");
  }
});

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

    const configured = page.getByRole("searchbox", { name: "Rechercher un pays configuré" });
    const marketList = page.getByRole("navigation", { name: "Liste des éléments, Pays" });
    await configured.fill("cote d'ivoire");
    await expect(marketList.getByRole("link")).toHaveCount(1);
    await expect(marketList.getByRole("link")).toContainText("Côte d’Ivoire");

    const search = page.getByRole("searchbox", { name: "Rechercher un pays", exact: true });
    await search.fill("CO");
    await expect(page.locator("select[name='code'] option[value='co']")).toHaveText("Colombie (CO)");
    await expect(page.locator("select[name='code'] option[value='ca']")).toHaveCount(0);
    await search.press("Enter");
    const country = page.getByLabel("Pays ou territoire");
    await expect(country.locator("option[value='ci']")).toHaveCount(0);
    await expect(country).toHaveValue("co");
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

    await page.getByRole("searchbox", { name: "Rechercher un pays", exact: true }).fill("colombie");
    const offerCountry = page.locator("select[name='marketCode']");
    await expect(offerCountry.locator("option[value='bf']")).toHaveCount(0);
    await offerCountry.selectOption({ label: "Colombie (CO)" });
    await page.getByRole("combobox", { name: "Produit", exact: true }).selectOption("gourde-isotherme");
    await page.getByRole("combobox", { name: "Partenaire", exact: true }).selectOption("ADCOMBO");
    await page.getByLabel("Identifiant externe", { exact: true }).fill("12345");
    await page.getByLabel("Prix actuel en unité minimale").fill("16900000");
    await page.getByLabel("Ancien prix en unité minimale (facultatif)").fill("33800000");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
    await expect(page.getByRole("link", { name: /Gourde isotherme · CO/ })).toBeVisible();

    const [{ results }] = executeLocalD1(`
      SELECT m.code, m.name, m.locale, m.currency, m.active AS marketActive,
        o.providerKey, o.externalId, o.adcomboApi, o.price, o.previousPrice
      FROM markets m JOIN offers o ON o.marketCode = m.code
      WHERE m.code = 'co' AND o.productSlug = 'gourde-isotherme'
    `);
    expect(results).toEqual([{
      code: "co", name: "Colombie", locale: "es-CO", currency: "COP", marketActive: 0,
      providerKey: "ADCOMBO", externalId: "12345", adcomboApi: 0, price: 16900000, previousPrice: 33800000,
    }]);
    expect((await page.request.get("/co/products")).status()).toBe(404);
  } finally {
    executeLocalD1("DELETE FROM offers WHERE marketCode = 'co' AND productSlug = 'gourde-isotherme'; DELETE FROM markets WHERE code = 'co'");
  }
});

test("a category appears on the global storefront as soon as it is saved", async ({ page }) => {
  const slug = `test-category-${randomUUID()}`;
  const name = "Facial Care";
  await page.setViewportSize({ width: 1280, height: 900 });
  try {
    await page.goto("/admin?section=categories");
    await page.getByLabel("Identifiant", { exact: true }).fill(testAdmin.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Administration", exact: true })).toBeVisible();
    await page.goto("/admin?section=categories");
    await page.getByLabel("Slug", { exact: true }).fill(slug);
    await page.getByLabel("Nom", { exact: true }).fill(name);
    await page.getByLabel("Choisir une image").setInputFiles("public/images/category-beaute.webp");
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
    await page.getByRole("link", { name: "Voir la boutique" }).click();

    const desktopCategory = page.getByRole("navigation", { name: "Nos univers" }).getByRole("link", { name });
    await expect(desktopCategory).toBeVisible();
    await expect(desktopCategory.locator("img")).toHaveAttribute("src", /^\/media\/products\//);
    await desktopCategory.click();
    await expect(page).toHaveURL(`/products?category=${slug}`);
    await expect(page.getByLabel(`Catégorie, ${name}`)).toBeVisible();
    await expect(page.getByText("Aucun produit ne correspond à ces filtres.")).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const mobileCategory = page.getByRole("navigation", { name: "Nos univers" }).getByRole("link", { name });
    await expect(mobileCategory).toHaveAttribute("href", `/products?category=${slug}`);
    await expect(mobileCategory).toBeVisible();
  } finally {
    executeLocalD1(`DELETE FROM categories WHERE slug = '${slug}'`);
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
    await page.goto("/ci/landing/casque-studio?utm_source=integration");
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
    await page.getByLabel(/Autoriser l’utilisation des paramètres de campagne/).check();
    await page.getByRole("button", { name: "Envoyer la commande" }).click();
    await expect(page.getByRole("heading", { name: "Demande reçue" })).toBeVisible();
    await expect(page.getByText("Client Test Manuel")).toHaveCount(0);
    const reference = new URL(page.url()).searchParams.get("ref");
    if (!reference || !/^[a-f0-9-]{36}$/i.test(reference)) throw new Error("Missing checkout reference.");
    const [submission] = executeLocalD1(`SELECT attribution FROM orders WHERE reference = '${reference}'`);
    expect(submission.results).toEqual([{ attribution: '{"utm_source":"integration"}' }]);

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

test("legacy demonstration orders stay out of the live order history and confirmation", async ({ page }) => {
  const reference = randomUUID();
  executeLocalD1(`
    INSERT INTO orders (reference, offerId, status, unitPrice, currency, quantity, createdAt)
    SELECT '${reference}', id, 'MOCK_ACCEPTED', price, 'XOF', 1, datetime('now') FROM offers
    WHERE marketCode = 'ci' AND productSlug = 'cabas-en-toile'
  `);
  try {
    await page.goto(`/ci/confirmation?ref=${reference}`);
    await expect(page.getByText("Page introuvable", { exact: true })).toBeVisible();
    await page.goto("/admin?section=orders");
    await page.getByLabel("Identifiant").fill(testAdmin.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
    await page.goto("/admin?section=orders");
    await expect(page.getByRole("heading", { name: "Dernières commandes" })).toBeVisible();
    await expect(page.getByRole("row", { name: new RegExp(reference) })).toHaveCount(0);
    const [result] = executeLocalD1(`SELECT reference FROM orders WHERE reference = '${reference}'`);
    expect(result.results).toEqual([{ reference }]);
  } finally {
    executeLocalD1(`DELETE FROM orders WHERE reference = '${reference}'`);
  }
});

test("an AdCombo offer cannot accept orders when the Worker live flag is off", async ({ page }) => {
  const offer = "marketCode = 'ci' AND productSlug = 'gourde-isotherme' AND providerKey = 'ADCOMBO'";
  const [{ results: [original] }] = executeLocalD1(`SELECT externalId, adcomboApi FROM offers WHERE ${offer}`);
  if (!original) throw new Error("Missing AdCombo offer.");
  executeLocalD1(`UPDATE offers SET externalId = '12345', adcomboApi = 1 WHERE ${offer}`);
  try {
    await page.goto("/ci/products/gourde-isotherme");
    await expect(page.getByText("Ce produit ne peut pas être commandé en ligne pour le moment.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Commander", exact: true })).toHaveCount(0);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    await page.goto("/ci/checkout/gourde-isotherme?click_id=test-click");
    await expect(page.getByText("Ce produit ne peut pas être commandé en ligne pour le moment.")).toBeVisible();
    await expect(page.locator(".order-form")).toHaveCount(0);
  } finally {
    const escapedId = String(original.externalId).replaceAll("'", "''");
    executeLocalD1(`UPDATE offers SET externalId = '${escapedId}', adcomboApi = ${Number(original.adcomboApi)} WHERE ${offer}`);
  }
});

test("an open checkout cannot place an order after its integration is disabled", async ({ page }) => {
  const offer = "marketCode = 'ci' AND productSlug = 'cabas-en-toile'";
  executeLocalD1(`UPDATE offers SET manualFulfillment = 1 WHERE ${offer}`);
  try {
    await page.goto("/ci/checkout/cabas-en-toile");
    const reference = await page.locator('input[name="reference"]').inputValue();
    if (!/^[a-f0-9-]{36}$/i.test(reference)) throw new Error("Missing checkout reference.");
    await page.getByLabel("Nom complet").fill("Client de test");
    await page.getByLabel("Téléphone", { exact: true }).fill("0100000000");
    await page.getByLabel("Ville").fill("Abidjan");
    await page.getByLabel("Adresse de livraison").fill("Adresse de test");
    executeLocalD1(`UPDATE offers SET manualFulfillment = 0 WHERE ${offer}`);
    await page.getByRole("button", { name: "Envoyer la commande" }).click();
    await expect(page.locator(".order-form").getByRole("alert")).toHaveText("Ce produit ne peut pas être commandé en ligne pour le moment.");
    const [result] = executeLocalD1(`SELECT reference FROM orders WHERE reference = '${reference}'`);
    expect(result.results).toEqual([]);
  } finally {
    executeLocalD1(`UPDATE offers SET manualFulfillment = 0 WHERE ${offer}`);
  }
});

test("previous prices are optional and mobile checkout uses the current price", async ({ page }) => {
  const offer = "marketCode = 'ci' AND productSlug = 'casque-studio'";
  const [{ results: [original] }] = executeLocalD1(`SELECT price, previousPrice, manualFulfillment FROM offers WHERE ${offer}`);
  expect(original).toBeDefined();
  const price = Number(original.price);
  const previousPrice = price + 5000;
  const display = (value: number) => `${new Intl.NumberFormat("fr-CI").format(value)} FCFA`;

  try {
    await page.goto("/admin?section=offers");
    await page.getByLabel("Identifiant").fill(testAdmin.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
    await page.goto("/admin?section=offers");
    await page.getByRole("link", { name: "Casque sans fil Studio · CI" }).click();
    await expect(page).toHaveURL(/section=offers&id=/);
    const editUrl = page.url();
    const previous = page.getByLabel("Ancien prix en unité minimale (facultatif)", { exact: true });
    const save = page.getByRole("button", { name: "Enregistrer" });
    await previous.fill(String(price));
    await save.click();
    await expect(page.getByRole("status")).toHaveText("L’ancien prix doit être supérieur au prix actuel.");

    await previous.fill(String(previousPrice));
    await page.getByLabel("Accepter les commandes à saisir manuellement dans CODinAfrica").check();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");

    await page.goto("/ci/products?q=casque+studio");
    await expect(page.locator(".product-price s")).toContainText(display(previousPrice));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/ci/landing/casque-studio");
    await expect(page.locator(".detail-price s")).toContainText(display(previousPrice));
    await expect(page.locator(".detail-price s")).toHaveCSS("text-decoration-line", "line-through");
    const jsonLd = page.locator('script[type="application/ld+json"]');
    expect(JSON.parse((await jsonLd.textContent()) ?? "").offers.price).toBe(price);
    await page.getByRole("link", { name: "Commander", exact: true }).click();
    await expect(page).toHaveURL(/#commande$/);
    const order = page.locator("#commande");
    await expect(order).toBeFocused();
    await expect(order).toHaveCSS("outline-style", "none");
    await expect(order.locator("output")).toHaveText(display(price));

    await page.goto(editUrl);
    await expect(previous).toHaveValue(String(previousPrice));
    await previous.fill("");
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Modifications enregistrées.");
    await page.goto("/ci/landing/casque-studio");
    await expect(page.locator(".detail-price")).toContainText(display(price));
    await expect(page.locator(".detail-price s")).toHaveCount(0);
  } finally {
    const previous = original.previousPrice === null ? "NULL" : Number(original.previousPrice);
    executeLocalD1(`UPDATE offers SET previousPrice = ${previous}, manualFulfillment = ${Number(original.manualFulfillment)} WHERE ${offer}`);
  }
});

test("product deletion keeps real orders and removes catalog records after confirmation", async ({ page }) => {
  const slug = `suppression-${randomUUID().slice(0, 8)}`;
  const name = `Produit ${slug}`;
  const offerId = randomUUID();
  const realOrder = randomUUID();
  const demoOrder = randomUUID();
  const campaignPath = `/ci/landing/${slug}`;
  const counts = () => executeLocalD1(`
    SELECT (SELECT count(*) FROM products WHERE slug = '${slug}') AS products,
      (SELECT count(*) FROM offers WHERE id = '${offerId}') AS offers,
      (SELECT count(*) FROM campaigns WHERE offerId = '${offerId}') AS campaigns,
      (SELECT count(*) FROM orders WHERE offerId = '${offerId}') AS orders
  `)[0].results[0];

  try {
    executeLocalD1(`
      INSERT INTO products (slug, name, description, categorySlug, features, media, published, searchText)
      SELECT '${slug}', '${name}', description, categorySlug, features, media, 1, '${name}'
      FROM products WHERE slug = 'casque-studio';
      INSERT INTO offers (id, marketCode, productSlug, providerKey, externalId, price, active, popular, isNew)
      VALUES ('${offerId}', 'ci', '${slug}', 'CODINAFRICA', 'SUPPRESSION-TEST', 18000, 1, 0, 0);
      INSERT INTO campaigns (id, offerId, marketCode, slug, config, published)
      SELECT '${randomUUID()}', '${offerId}', 'ci', '${slug}', config, 1
      FROM campaigns WHERE marketCode = 'ci' AND slug = 'casque-studio';
      INSERT INTO orders (reference, offerId, status, unitPrice, currency, quantity, createdAt) VALUES
      ('${realOrder}', '${offerId}', 'SUBMITTED', 18000, 'XOF', 1, datetime('now')),
      ('${demoOrder}', '${offerId}', 'MOCK_ACCEPTED', 18000, 'XOF', 1, datetime('now'));
    `);
    expect((await page.request.get(campaignPath)).status()).toBe(200);
    await page.goto(`/admin?section=products&id=${slug}`);
    await page.getByLabel("Identifiant", { exact: true }).fill(testAdmin.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration");
    await page.goto(`/admin?section=products&id=${slug}`);

    const trigger = page.getByRole("button", { name: "Supprimer le produit", exact: true });
    const dialog = page.getByRole("dialog", { name: `Supprimer ${name} ?` });
    const confirm = dialog.getByRole("button", { name: "Supprimer définitivement", exact: true });
    await trigger.click();
    await dialog.getByRole("button", { name: "Annuler" }).click();
    await expect(dialog).toBeHidden();
    expect(counts()).toEqual({ products: 1, offers: 1, campaigns: 1, orders: 2 });

    await trigger.click();
    await confirm.click();
    await expect(dialog.getByRole("alert")).toContainText("Ce produit est lié à des commandes.");
    expect(counts()).toEqual({ products: 1, offers: 1, campaigns: 1, orders: 2 });

    executeLocalD1(`DELETE FROM orders WHERE reference = '${realOrder}'`);
    const staleEditor = await page.context().newPage();
    await staleEditor.goto(`/admin?section=products&id=${slug}`);
    await expect(staleEditor.getByLabel("Nom", { exact: true })).toHaveValue(name);

    await page.setViewportSize({ width: 390, height: 844 });
    await confirm.click();
    await expect(page.getByRole("status")).toHaveText("Produit supprimé.");
    await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);
    expect((await page.request.get(campaignPath)).status()).toBe(404);
    expect((await page.request.get(`/ci/products/${slug}`)).status()).toBe(404);

    await staleEditor.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(staleEditor.getByRole("status")).toHaveText("Ce produit a été supprimé. Revenez à la liste des produits.");
    expect(counts()).toEqual({ products: 0, offers: 0, campaigns: 0, orders: 0 });
  } finally {
    executeLocalD1(`
      DELETE FROM orders WHERE reference IN ('${realOrder}', '${demoOrder}');
      DELETE FROM campaigns WHERE offerId = '${offerId}';
      DELETE FROM offers WHERE id = '${offerId}';
      DELETE FROM products WHERE slug = '${slug}';
    `);
  }
});

test("D1 powers catalog search, authorized edits and campaign publishing", async ({ page, baseURL }) => {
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
  await page.goto(offerHref);
  const price = page.getByLabel("Prix actuel en unité minimale");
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
  await page.getByLabel("Prix actuel en unité minimale").fill("10000");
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
  await expect(page.locator("#inicio #main-pic")).toBeVisible();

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
  await expect(page.getByRole("link", { name: "Voir la page publiée" })).toHaveAttribute("href", `/ci/landing/${campaignSlug}`);
  await page.goto(`/ci/landing/${campaignSlug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Un angle de campagne inédit");
  await expect(page.getByText("Ce produit ne peut pas être commandé en ligne pour le moment.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Découvrir l’offre Studio" })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await expect(page.getByText("Présentation spécifique")).toBeVisible();
  const campaignArticle = page.locator("#inicio");
  await expect(campaignArticle).toHaveCSS("background-color", "rgb(234, 217, 207)");
  const [{ results: [{ color }] }] = executeLocalD1(`SELECT json_extract(config, '$.media[0].photoColor') AS color FROM campaigns WHERE slug = '${campaignSlug}'`);
  expect(color).toMatch(/^#[a-f0-9]{6}$/i);
  const button = productPalette("tech", color).button;
  await expect(campaignArticle).toHaveCSS("--button", button);

  executeLocalD1(`UPDATE campaigns SET config = json_remove(config, '$.media[0].photoColor') WHERE slug = '${campaignSlug}'`);
  await page.reload();
  await expect.poll(async () => {
    const sampled = await campaignArticle.evaluate((article) => getComputedStyle(article).getPropertyValue("--button").trim());
    const deltas = [1, 3, 5].map((index) => Math.abs(parseInt(sampled.slice(index, index + 2), 16) - parseInt(button.slice(index, index + 2), 16)));
    return Math.max(...deltas);
  }).toBeLessThanOrEqual(8);
  await expect(campaignArticle).toHaveCSS("background-color", "rgb(234, 217, 207)");
  await page.goto("/ci/landing/casque-studio");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Faites place à votre musique.");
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
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Faites place à votre musique.");

  await page.goto("/admin?section=orders");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("heading", { name: "Connexion à l’administration" })).toBeVisible();
});
