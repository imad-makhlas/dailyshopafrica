import { expect, test } from "@playwright/test";

test("homepage, market selector and accent-insensitive search", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/ci$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Les essentiels,bien choisis.");
  await expect(page.getByRole("heading", { name: "Nos univers" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Produits populaires" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nouveautés", exact: true })).toBeVisible();
  await expect(page.getByAltText("Céramique et linge écru baignés de lumière naturelle")).toBeVisible();
  await expect.poll(() => page.getByAltText("Céramique et linge écru baignés de lumière naturelle").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

  await page.getByLabel("Choisir le pays, Côte d’Ivoire sélectionné").click();
  await expect(page.getByText("Burkina Faso")).toBeVisible();
  await expect(page.getByRole("link", { name: "Burkina Faso" })).toHaveCount(0);

  const search = page.getByRole("searchbox", { name: "Rechercher un produit" });
  await search.fill("savon ambre");
  await search.press("Enter");
  await expect(page.getByText("1 produit", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Distributeur de savon Ambré" })).toBeVisible();
});

test("category and price sorting only show products in the selected market", async ({ page, request }) => {
  await page.goto("/ci/categories/tech", { waitUntil: "domcontentloaded" });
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

test("mobile filter menus show one checked choice and stay within the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ci/products?sort=new", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Catégorie, Toutes les catégories").click();
  const choices = page.getByRole("group", { name: "Catégorie", exact: true });
  await expect(choices.getByRole("radio", { name: "Toutes les catégories" })).toBeChecked();
  const categoryPanel = (await choices.boundingBox())!;
  expect(categoryPanel.x).toBeGreaterThanOrEqual(0);
  expect(categoryPanel.x + categoryPanel.width).toBeLessThanOrEqual(390);
  await choices.getByText("Maison & déco", { exact: true }).click();
  await expect(choices).toBeHidden();
  await expect(page.getByLabel("Catégorie, Maison & déco")).toBeVisible();

  await page.getByLabel("Trier par, Nouveautés").click();
  const sort = page.getByRole("group", { name: "Trier par", exact: true });
  await expect(sort.getByRole("radio", { name: "Nouveautés" })).toBeChecked();
  const sortPanel = (await sort.boundingBox())!;
  expect(sortPanel.x).toBeGreaterThanOrEqual(0);
  expect(sortPanel.x + sortPanel.width).toBeLessThanOrEqual(390);
  await page.getByRole("heading", { level: 1 }).click();
  await expect(sort).toBeHidden();
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page).toHaveURL(/category=maison/);
  await expect(page.getByText("2 produits", { exact: true })).toBeVisible();
});

test("mobile storefront fits the viewport and navigates to a product", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ci", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("link", { name: "Explorer la boutique" }).click();
  await expect(page).toHaveURL(/\/ci\/products$/);
  await page.getByRole("link", { name: /Casque sans fil Studio/ }).click();
  await expect(page).toHaveURL(/\/ci\/products\/casque-studio$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Casque sans fil Studio");
  await expect(page.getByRole("link", { name: "Simuler une commande" })).toBeVisible();
});

test("distinct campaign layouts share validated mock checkout", async ({ page }) => {
  await page.goto("/ci/landing/lampe-aura", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".campaign-editorial")).toBeVisible();
  await page.goto("/ci/landing/casque-studio?utm_source=demo&utm_campaign=studio", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".campaign-feature")).toBeVisible();
  await page.getByLabel("Nom fictif").fill("Client Démo");
  await page.getByLabel("Téléphone fictif").fill("abc");
  await page.getByLabel("Ville").fill("Abidjan");
  await page.getByRole("button", { name: "Confirmer la simulation" }).click();
  await expect(page.locator(".order-form").getByRole("alert")).toContainText("8 à 15 chiffres");
  await expect(page.getByLabel("Nom fictif")).toHaveValue("Client Démo");
  await page.getByLabel("Téléphone fictif").fill("0100000000");
  await expect(page.getByLabel("Ville")).toHaveValue("Abidjan");
  await page.getByRole("button", { name: "Confirmer la simulation" }).click();
  await expect(page).toHaveURL(/\/ci\/confirmation\?ref=/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simulation terminée.");
});
