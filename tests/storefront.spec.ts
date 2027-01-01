import { expect, test } from "@playwright/test";

test("desktop product links open a new tab at the top of the product page", async ({ page }) => {
  await page.setViewportSize({ width: 1346, height: 900 });
  await page.goto("/");
  const spotlight = page.getByRole("complementary", { name: "À la une" });
  await expect(spotlight.getByRole("link", { name: "Casque sans fil Studio" })).toHaveAttribute("target", "_blank");
  await expect(spotlight.getByRole("link", { name: "Découvrir le produit" })).toHaveAttribute("target", "_blank");
  const selection = page.getByRole("region", { name: "La sélection du jour" });
  const product = selection.getByRole("link", { name: /Casque sans fil Studio/ });
  await expect(product).toHaveAttribute("target", "_blank");
  const [tab] = await Promise.all([page.waitForEvent("popup"), product.click()]);
  try {
    await expect(tab).toHaveURL("/ci/landing/casque-studio");
    await expect(tab.getByRole("heading", { level: 1 })).toHaveText("Faites place à votre musique.");
    await expect.poll(() => tab.evaluate(() => window.scrollY)).toBe(0);
    await expect(page).toHaveURL("/");
  } finally {
    await tab.close();
  }
});

test("mobile product links start the product page at the top after scrolling the catalog", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ci/products");
  const product = page.getByRole("link", { name: /Montre digitale Forme/ });
  await product.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  await product.click();
  await expect(page).toHaveURL("/ci/products/montre-digitale");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Montre digitale Forme");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("desktop footer works across the storefront and its legal pages", async ({ page }) => {
  await page.setViewportSize({ width: 1346, height: 900 });
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const privacy = footer.getByRole("link", { name: "Confidentialité" });
  const terms = footer.getByRole("link", { name: "Conditions générales" });

  await privacy.click();
  await expect(page).toHaveURL("/info/privacy");
  await expect(footer).toHaveCount(1);
  await terms.click();
  await expect(page).toHaveURL("/info/terms");

  for (const url of ["/products", "/favorites", "/help", "/ci/products/enceinte-pocket", "/ci/landing/casque-studio"]) {
    await page.goto(url);
    await expect(footer).toHaveCount(1);
    await expect(privacy).toHaveAttribute("href", "/info/privacy");
    await expect(terms).toHaveAttribute("href", "/info/terms");
    await footer.getByRole("button", { name: "Livraison locale" }).click();
    await expect(page.getByRole("dialog", { name: "Service client" }).locator("details[open] summary"))
      .toHaveText("Où ma commande peut-elle être livrée ?");
    await page.keyboard.press("Escape");
  }
  await terms.click();
  await expect(page).toHaveURL("/info/terms");
});
import { extractProductColor, productPalette } from "../src/domain/product-theme";

test("homepage, market selector and accent-insensitive search", async ({ page, request }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Le quotidien, autrement.");
  await expect(page.getByRole("navigation", { name: "Nos univers" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "La sélection du jour" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nouveautés", exact: true })).toBeVisible();
  expect((await request.get("/ci")).status()).toBe(404);
  const hero = page.getByRole("region", { name: "Le quotidien, autrement." });
  await expect.poll(() => hero.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(hero.getByRole("link", { name: "Explorer le catalogue" })).toHaveAttribute("href", "/products");
  const spotlight = page.getByRole("complementary", { name: "À la une" });
  await expect(spotlight.getByRole("link", { name: "Découvrir le produit" })).toHaveAttribute("href", /^\/ci\/landing\//);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\/dailyshopafrica\.store\/?$/);
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Catalogue" }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.locator(".product-card")).toHaveCount(8);
  const filters = page.getByRole("form", { name: "Filtres des produits" });
  await filters.getByLabel("Pays, Tous les pays").click();
  const countryOption = page.locator(".catalog-option").filter({ hasText: "Côte d’Ivoire" });
  await expect(countryOption.locator('img[src="/flags/ci.png"]')).toBeVisible();
  await countryOption.click();
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page).toHaveURL(/\/ci\/products$/);
  await expect(page.getByRole("navigation", { name: "Fil d’Ariane" }).getByRole("link", { name: "Accueil" })).toHaveAttribute("href", "/");
  await expect(page.getByRole("banner").getByLabel(/Choisir le pays/)).toHaveCount(0);
  await filters.getByLabel("Pays, Côte d’Ivoire").click();
  await expect(page.getByRole("radio", { name: /Burkina Faso/ })).toBeDisabled();
  await page.locator(".catalog-option").filter({ hasText: "Tous les pays" }).click();
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/products");
  await expect(filters.getByLabel("Pays, Tous les pays")).toBeVisible();

  const search = page.getByRole("searchbox", { name: "Rechercher un produit" });
  await search.fill("savon ambre");
  await search.press("Enter");
  await expect(page.getByText("1 produit", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Distributeur de savon Ambré" })).toBeVisible();
});

test("category and price sorting only show products in the selected market", async ({ page, request }) => {
  await page.goto("/ci/categories/tech");
  const sortMenu = page.getByLabel("Trier par, Notre sélection");
  await sortMenu.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Notre sélection" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Prix croissant" })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Trier par, Prix croissant")).toBeFocused();
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page.getByText("2 produits", { exact: true })).toBeVisible();
  await expect(page.locator("article h3")).toHaveText(["Enceinte Bluetooth Pocket", "Casque sans fil Studio"]);
  expect((await request.get("/bf/products")).status()).toBe(404);
  expect((await request.get("/ci/products/non-publie")).status()).toBe(404);
  expect((await request.get("/admin")).status()).toBe(404);
});

test("header preferences select the market and remember the storefront language", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const header = page.getByRole("banner");
  const marketBar = header.locator(".market-bar");
  await expect(marketBar).toBeHidden();
  const country = header.getByLabel("Pays, Tous les pays");
  const countryOption = header.getByRole("link", { name: "Côte d’Ivoire" });
  await country.click();
  await expect(countryOption).toBeVisible();
  await page.getByRole("heading", { name: "La sélection du jour" }).click();
  await expect(countryOption).toBeHidden();

  const language = header.getByLabel("Langue, Français");
  await language.click();
  await expect(header.getByRole("button", { name: "English" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(header.getByRole("button", { name: "English" })).toBeHidden();
  await expect(language).toBeFocused();
  await language.click();
  await header.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "The daily edit" })).toBeVisible();
  await expect(marketBar).toBeHidden();

  await header.getByLabel("Country, All countries").click();
  await header.getByRole("link", { name: "Ivory Coast", exact: true }).click();
  await expect(page).toHaveURL(/\/ci\/products$/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(header.getByLabel("Pays, Côte d’Ivoire")).toBeVisible();
  await header.getByLabel("Langue, Français").click();
  await header.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Catalog");
  await expect(marketBar).toBeHidden();
  await expect(header.getByLabel("Country, Ivory Coast")).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("DailyShop Africa. All rights reserved.");
  await expect(footer.getByRole("link", { name: "Privacy" })).toBeHidden();
  await footer.getByRole("button", { name: "Information" }).click();
  await footer.getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/info\/privacy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await header.getByLabel("Language, English").click();
  await header.getByRole("button", { name: "Español" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacidad");
  // The shared privacy page has no market. Check localized market names on its country links.
  await header.getByLabel("País, Todos los países").click();
  await header.getByRole("link", { name: "Costa de Marfil", exact: true }).click();
  await expect(page).toHaveURL(/\/ci\/products$/);
  await expect(header.getByLabel("País, Costa de Marfil")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/info\/privacy$/);
  await header.getByLabel("Idioma, Español").click();
  await header.getByRole("button", { name: "Français" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confidentialité");
  await header.getByLabel("Pays, Tous les pays").click();
  await header.getByRole("link", { name: "Côte d’Ivoire", exact: true }).click();
  await expect(page).toHaveURL(/\/ci\/products$/);
  await expect(header.getByLabel("Pays, Côte d’Ivoire")).toBeVisible();
  await expect(footer).toContainText("DailyShop Africa. Tous droits réservés.");
});

test("mobile homepage category photos and labels open matching results", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  const categories = page.getByRole("navigation", { name: "Nos univers" });
  await expect(categories.getByRole("link")).toHaveCount(4);
  const tech = categories.getByRole("link", { name: "Tech & accessoires" });
  await tech.locator("img").click();
  await expect(page).toHaveURL(/\/products\?category=tech$/);
  await expect(page.locator("article h3")).toHaveText(["Casque sans fil Studio", "Enceinte Bluetooth Pocket"]);
  await page.goBack();
  await categories.getByText("Mode & lifestyle").click();
  await expect(page).toHaveURL(/\/products\?category=lifestyle$/);
  await expect(page.locator("article")).toHaveCount(3);
});

test("mobile homepage shows the catalog, remembers favorites, and opens help", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const selection = page.getByRole("region", { name: "La sélection du jour" });
  const discovery = page.getByRole("region", { name: "À découvrir" });
  await expect(selection.getByRole("article")).toHaveCount(2);
  await expect(discovery.getByRole("article")).toHaveCount(6);
  await expect(discovery.getByText("Articles de démo")).toBeVisible();
  await expect(discovery.locator("details")).toHaveCount(0);
  const photos = discovery.locator(".product-image");
  const [left, right] = await Promise.all([photos.first().boundingBox(), photos.nth(1).boundingBox()]);
  expect(left!.y).toBe(right!.y);
  expect(left!.x).toBeLessThan(right!.x);
  expect(left!.width).toBeCloseTo(left!.height, 0);
  const heart = discovery.getByRole("button").first();
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav.getByRole("link", { name: "Accueil" })).toHaveAttribute("aria-current", "page");
  const product = "Casque sans fil Studio";
  await selection.getByRole("button", { name: `Ajouter aux favoris · ${product}` }).click();
  await page.reload();
  await expect(selection.getByRole("button", { name: `Retirer des favoris · ${product}` })).toHaveAttribute("aria-pressed", "true");
  await nav.getByRole("link", { name: /Favoris/ }).click();
  await expect(page).toHaveURL(/\/favorites$/);
  await expect(page.getByRole("heading", { name: "Mes favoris" })).toBeVisible();
  await expect(page.locator("article a")).toHaveAttribute("href", "/ci/products/casque-studio");
  await expect(page.getByText("1 article", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: `Retirer des favoris · ${product}` }).click();
  await expect(page.getByRole("heading", { name: "Aucun favori pour le moment" })).toBeVisible();
  await page.getByRole("link", { name: "Voir le catalogue" }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole("article")).toHaveCount(8);
  await expect(nav.getByRole("link", { name: "Catalogue" })).toHaveAttribute("aria-current", "page");
  const last = page.locator("article").last();
  const name = await last.locator("h3").innerText();
  await last.getByRole("button").click();
  await expect(page.locator("article h3").first()).toHaveText(name);
  await expect(nav.getByRole("link", { name: /Favoris/ })).toContainText("1");
  await page.getByRole("button", { name: "Filtres des produits" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByText("Prix croissant").click();
  await sheet.getByRole("button", { name: "Afficher les produits" }).click();
  await expect(page).toHaveURL(/\/products\?sort=price-asc$/);
  const prices = (await page.locator("article .product-price").allTextContents())
    .map(text => Number(text.replace(/\D/g, "")));
  expect(prices).toHaveLength(8);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
  await nav.getByRole("link", { name: "Aide" }).click();
  await expect(page.getByRole("heading", { name: "Besoin d’aide ?" })).toBeVisible();
  await page.getByText("Où retrouver mes favoris ?").click();
  await page.getByRole("link", { name: "Mes favoris" }).click();
  await expect(page.locator("article h3")).toHaveText([name]);
});

test("mobile filter menus apply category, cap, sort and search, and reset", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ci/products");
  const trigger = page.getByRole("button", { name: "Filtres des produits" });
  const searchBar = page.getByRole("search", { name: "Recherche dans la boutique" });
  const sheet = page.getByRole("dialog", { name: "Filtres et tri" });
  await trigger.click();
  await expect(sheet.getByRole("radio", { name: "Toutes", exact: true })).toBeChecked();
  await sheet.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(searchBar).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await trigger.click();
  await page.mouse.click(15, 15);
  await expect(sheet).toBeHidden();
  await expect(searchBar).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await trigger.press("Enter");
  await sheet.getByText("Tech & accessoires").click();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(searchBar).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await trigger.click();
  await expect(sheet.getByRole("radio", { name: "Toutes", exact: true })).toBeChecked();
  await sheet.getByText("Tech & accessoires").click();
  await sheet.getByText(/15\s000 FCFA/).click();
  await sheet.getByText("Prix croissant").click();
  await sheet.getByRole("button", { name: "Afficher les produits" }).click();
  await expect(page).toHaveURL(/\/ci\/products\?category=tech&maxPrice=15000&sort=price-asc$/);
  await expect(page.locator("article h3")).toHaveText(["Enceinte Bluetooth Pocket"]);
  await trigger.click();
  await expect(sheet.getByRole("radio", { name: "Prix croissant" })).toBeChecked();
  await sheet.getByRole("button", { name: "Réinitialiser" }).click();
  await expect(page).toHaveURL(/\/ci\/products$/);
  await expect(searchBar).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await expect(page.getByRole("article")).toHaveCount(8);
  await page.getByRole("searchbox").fill("casque");
  await trigger.click();
  await sheet.getByRole("button", { name: "Afficher les produits" }).click();
  await expect(page).toHaveURL(/\/ci\/products\?q=casque$/);
  await expect(page.locator("article h3")).toHaveText(["Casque sans fil Studio"]);
});

test("mobile storefront fits the viewport and navigates to a product", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("link", { name: "Tout voir", exact: true }).click();
  await expect(page).toHaveURL(/\/products$/);
  await page.getByRole("link", { name: /Casque sans fil Studio/ }).click();
  await expect(page).toHaveURL(/\/ci\/landing\/casque-studio$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Faites place à votre musique.");
  await expect(page.getByRole("link", { name: "Essayer le formulaire" })).toBeVisible();
});

test("campaigns use the V2 layout and share validated mock checkout", async ({ page }) => {
  await page.goto("/ci/landing/lampe-aura", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#inicio #photo")).toBeVisible();
  await page.goto("/ci/products/casque-studio?utm_source=demo&utm_campaign=studio");
  await expect(page).toHaveURL(/\/ci\/landing\/casque-studio\?utm_source=demo&utm_campaign=studio$/);
  await expect(page.locator("#inicio #photo")).toBeVisible();
  await expect(page.locator("#inicio")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const choices = page.getByRole("radio");
  await choices.nth(1).check();
  await expect(page.locator("#producto [data-total]")).toHaveText("49 800 FCFA");
  await choices.first().check();
  await page.locator("#producto [data-buy]").click();
  await expect(page.locator("#checkout [data-total]")).toHaveText("24 900 FCFA");
  await expect(page.locator('#checkout input[name=utm_source]')).toHaveValue("demo");
  await page.getByLabel("Nom complet").fill("Client Démo");
  await page.getByLabel("Téléphone", { exact: true }).fill("abc");
  await page.getByLabel("Ville").fill("Abidjan");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.locator("#checkout").getByRole("alert")).toContainText("8 à 15 chiffres");
  await expect(page.getByLabel("Nom complet")).toHaveValue("Client Démo");
  await page.getByLabel("Téléphone", { exact: true }).fill("0100000000");
  await expect(page.getByLabel("Ville")).toHaveValue("Abidjan");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/ci\/confirmation\?ref=/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aperçu terminé.");
});

test("products without a campaign use the V2 landing across screen widths", async ({ page }) => {
  await page.goto("/ci/products/enceinte-pocket");
  const article = page.locator("#inicio");
  await expect(article).toBeVisible();
  await expect(page.getByRole("banner").getByText("Côte d’Ivoire")).toBeVisible();
  await expect(article.getByRole("list", { name: "Points forts" }).getByText("Format compact")).toBeVisible();
  await expect(article.getByRole("heading", { name: "Enceinte Bluetooth Pocket", exact: true })).toBeVisible();
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const buy = article.locator("#producto [data-buy]");
    await expect(buy).toBeVisible();
    await expect(buy.locator('use[href="#ds-bag"]')).toHaveCount(1);
    await expect(article.locator("#main-pic")).toBeVisible();
    await expect(article.locator("#shipping")).toHaveText("À confirmer");
    await expect(article.getByText("Livraison offerte")).toHaveCount(0);
    await expect(article.locator("#packs input:visible")).toHaveCount(2);
  }
  const color = await article.evaluate(el => el.style.getPropertyValue("--forest"));
  await article.locator("#show-more").click();
  await article.getByRole("radio").nth(2).check();
  await article.locator("#producto [data-buy]").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator("#checkout [data-total]")).toHaveText("44 700 FCFA");
  await expect(page.locator("#fee")).toHaveText("À confirmer");
  await expect(page.locator("#checkout input[name=quantity]")).toHaveValue("3");
  await expect(page.locator("#checkout input[name=address]")).toHaveCount(0);
  await page.locator("#edit").click();
  await expect(article.getByRole("radio").nth(2)).toBeFocused();
  const suggestions = page.getByRole("region", { name: "À découvrir aussi" });
  await expect(suggestions.locator(".product-card")).toHaveCount(4);
  await expect(suggestions.locator('a[href="/ci/products/enceinte-pocket"]')).toHaveCount(0);
  await page.goto("/ci/products/gourde-isotherme");
  await expect(article.locator("#main-pic")).toBeVisible();
  await page.goto("/ci/landing/lampe-aura");
  expect(await article.evaluate(el => el.style.getPropertyValue("--forest"))).not.toBe(color);
  const campaignPhoto = article.locator("#main-pic");
  await expect(campaignPhoto.locator("..")).toHaveCSS("background-image", "none");
  await expect(campaignPhoto).toHaveCSS("padding", "0px");
});

test("mobile campaign photos expand and touch controls respect order limits", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/ci/landing/lampe-aura");
  const enlarge = page.getByRole("button", { name: "Agrandir l’image" });
  await enlarge.click();
  await expect(page.getByRole("dialog").getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(enlarge).toBeFocused();
  const options = page.getByRole("radio");
  await page.locator("#show-more").click();
  await expect(options).toHaveCount(5);
  await options.last().check();
  await page.locator("#producto [data-buy]").click();
  await expect(page.locator("#checkout")).toBeVisible();
  await expect(page.locator("#checkout [data-total]")).toHaveText("94 500 FCFA");
  await expect(page.locator("#checkout input[name=quantity]")).toHaveValue("5");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("mobile product actions share favorites, keep the order link reachable and reveal local terms", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/ci/products/enceinte-pocket");
  const save = page.getByRole("button", { name: /Ajouter aux favoris · Enceinte Bluetooth Pocket/ });
  await save.click();
  await expect(page.getByRole("button", { name: /Retirer des favoris · Enceinte Bluetooth Pocket/ })).toHaveAttribute("aria-pressed", "true");
  const order = page.locator("#sticky button");
  await expect(order).toBeInViewport();
  await order.click();
  await expect(page.locator("#checkout")).toBeVisible();
  await page.keyboard.press("Escape");
  const delivery = page.locator("details").filter({ hasText: "Conditions de livraison" });
  await delivery.locator("summary").click();
  await expect(delivery.locator("p")).toContainText("La livraison");
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  await expect(order).toBeInViewport();
  await order.click();
  await expect(page.locator("#checkout")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.goto("/favorites");
  await expect(page.getByRole("link", { name: /Enceinte Bluetooth Pocket/ })).toBeVisible();
});

test("mobile checkout preserves contact details while editing quantity", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ci/landing/casque-studio");
  await page.locator("#producto [data-buy]").click();
  const name = page.getByLabel("Nom complet");
  const phone = page.getByLabel("Téléphone", { exact: true });
  await name.fill("Client Démo");
  await phone.fill("0100000000");
  await page.locator("#edit").click();
  await page.getByRole("radio").nth(1).check();
  await page.locator("#producto [data-buy]").click();
  await expect(page.locator("#checkout input[name=quantity]")).toHaveValue("2");
  await expect(name).toHaveValue("Client Démo");
  await expect(phone).toHaveValue("0100000000");
});

test("product color extraction excludes the backdrop and campaign text stays legible", () => {
  const width = 40;
  const canvas = new Uint8ClampedArray(width * width * 4);
  const colors = [
    { color: [31, 86, 58], hex: "#1f563a" },
    { color: [198, 130, 125], hex: "#c6827d" },
    { color: [30, 55, 107], hex: "#1e376b" },
    { color: [25, 25, 25], hex: "#191919" },
  ];
  const backgrounds = new Set<string>();
  for (const sample of colors) {
    for (let y = 0; y < width; y++) {
      for (let x = 0; x < width; x++) {
        const foreground = x > 11 && x < 29 && y > 7 && y < 33;
        const lighting = Math.round(x * 1.7);
        canvas.set([...(foreground ? sample.color : [245 - lighting, 235 - lighting, 225 - lighting]), 255], (y * width + x) * 4);
      }
    }
    const color = extractProductColor(canvas, width, width);
    expect(color).toBe(sample.hex);
    backgrounds.add(productPalette("parfums", color).background);
  }
  expect(backgrounds.size).toBe(4);
  expect(extractProductColor(new Uint8ClampedArray(canvas.length), width, width)).toBeUndefined();
  expect(productPalette("parfums", undefined, {
    background: "#171717", foreground: "#171717", button: "#ffffff",
  })).toMatchObject({ foreground: "#ffffff", buttonText: "#000000" });
});
