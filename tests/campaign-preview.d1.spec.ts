import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { testAdmin } from "../playwright.d1.config";

function runTestD1(statement: string) {
  return JSON.parse(execFileSync(process.execPath, [
    "node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", "--env", "local", "--local",
    "--persist-to", ".wrangler/d1-test-state", "--json", "--command", statement,
  ], { encoding: "utf8", timeout: 120_000 }));
}

test("an admin can preview V2 privately and publish it on the product route", async ({ page, browser, baseURL }) => {
  const productSlug = "cabas-en-toile";
  const slug = `v2-cabas-${randomUUID()}`;
  const productURL = `/ci/products/${productSlug}`;
  const landingURL = `/ci/landing/${slug}`;
  const offer = `marketCode = 'ci' AND productSlug = '${productSlug}'`;
  const originalMode = Number(runTestD1(`SELECT manualFulfillment FROM offers WHERE ${offer}`)[0].results[0].manualFulfillment);
  page.setDefaultTimeout(20_000);
  await page.goto("/admin?section=campaigns");
  await page.getByLabel("Identifiant", { exact: true }).fill(testAdmin.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.getByRole("link", { name: "Pages de campagne", exact: true }).click();
  let saved = false;
  try {
    await page.locator('select[name="offerId"]').selectOption({ label: "Cabas en toile · CI" });
    await page.getByLabel("Slug de campagne").fill(slug);
    await page.locator('select[name="layout"]').selectOption("PREVIEW_V2");
    await page.getByLabel("Titre", { exact: true }).fill("Cabas en toile V2");
    await page.getByLabel("Texte d’introduction").fill("Un cabas en toile pour le quotidien.");
    await page.getByLabel("Texte du bouton").fill("Commander");
    await page.getByLabel("Mode de paiement affiché").fill("Paiement à la réception");
    await page.getByLabel("Livraison du premier pack").fill("2500");
    await page.getByLabel("Autres packs").fill("2 | 44000 | 0");
    await page.getByLabel("Champs fictifs").fill("Nom complet | Client de démonstration\nVille | Abidjan");
    await page.getByLabel("Caractéristiques (titre | texte)").fill("Matière | Toile");
    await expect(page.getByLabel("Publiée", { exact: true })).not.toBeChecked();
    await page.getByRole("button", { name: "Enregistrer" }).click();

    const link = page.getByRole("link", { name: "Prévisualiser la landing V2" });
    await expect(link).toBeVisible();
    saved = true;
    const editorURL = page.url();
    const preview = await link.getAttribute("href");
    expect(preview).toMatch(/^\/admin\/campaigns\/[^/]+\/preview$/);
    if (!preview) throw new Error("Aperçu manquant");
    await page.goto(preview);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cabas en toile V2");
    await expect(page.getByText("Toile", { exact: true })).toBeVisible();
    await expect(page.locator("#shipping")).toHaveText(/2\s500 FCFA/);
    await page.getByRole("radio").nth(1).check();
    await expect(page.locator("#shipping")).toHaveText("Offerte");
    const posted: string[] = [];
    page.on("request", request => {
      if (request.method() === "POST") posted.push(request.url());
    });
    await page.locator("#producto [data-buy]").click();
    await expect(page.getByLabel("Nom complet")).toHaveValue("Client de démonstration");
    await expect(page.locator("#checkout [data-total]")).toHaveText(/44\s000 FCFA/);
    await page.getByRole("button", { name: "Simuler la commande" }).click();
    await expect(page.getByRole("heading", { name: "Simulation terminée" })).toBeVisible();
    expect(posted).toEqual([]);

    const guest = await browser.newContext({ baseURL });
    try {
      expect((await guest.request.get(preview)).status()).toBe(404);
      expect((await guest.request.get(landingURL)).status()).toBe(404);
      expect((await guest.request.get("/co/landing/glowy-care-serum")).status()).toBe(404);
      const storefront = await guest.newPage();
      await storefront.goto(productURL);
      expect(new URL(storefront.url()).pathname).toBe(productURL);
      await expect(storefront.locator("#inicio")).toBeVisible();
      await expect(storefront.getByRole("heading", { level: 1 })).toHaveText("Cabas en toile");

      await page.goto(editorURL);
      await page.getByLabel("Publiée", { exact: true }).check();
      await page.getByRole("button", { name: "Enregistrer" }).click();
      await expect(page.getByRole("link", { name: "Voir la page publiée" })).toHaveAttribute("href", landingURL);

      runTestD1(`UPDATE offers SET manualFulfillment = 0 WHERE ${offer}`);
      const attribution = "?utm_source=campaign-test";
      await storefront.goto(productURL + attribution);
      expect(new URL(storefront.url()).pathname).toBe(landingURL);
      await expect(storefront.getByRole("heading", { level: 1 })).toHaveText("Cabas en toile V2");
      await expect(storefront.getByText("Toile", { exact: true })).toBeVisible();
      await expect(storefront.getByText("Ce produit ne peut pas être commandé en ligne pour le moment.")).toBeVisible();
      await expect(storefront.locator("#checkout, #packs, #shipping, #producto [data-buy]")).toHaveCount(0);
      await expect(storefront.getByText("Client de démonstration")).toHaveCount(0);
      await expect(storefront.locator("#producto a[href='#product-help']")).toBeVisible();
      const footer = storefront.getByRole("contentinfo");
      await expect(footer).toHaveCSS("background-color", "rgb(248, 249, 246)");
      await expect(footer.locator("a[href='/info/privacy']")).toBeVisible();
      await expect(footer.locator("a[href='/info/terms']")).toBeVisible();

      runTestD1(`UPDATE offers SET manualFulfillment = 1 WHERE ${offer}`);
      await storefront.reload();
      const checkout = storefront.locator("#producto [data-buy]");
      await expect(storefront.locator("#shipping")).toHaveText("À confirmer");
      await checkout.click();
      await expect(storefront.locator("#checkout")).toBeVisible();
      await expect(storefront.locator("#checkout input[name=utm_source]")).toHaveValue("campaign-test");

      await page.goto(editorURL);
      await page.getByLabel("Publiée", { exact: true }).uncheck();
      await page.getByRole("button", { name: "Enregistrer" }).click();
      await expect(page.getByRole("link", { name: "Voir la page publiée" })).toHaveCount(0);
      expect((await guest.request.get(landingURL)).status()).toBe(404);
    } finally {
      await guest.close();
    }
  } finally {
    if (saved) runTestD1(`
      DELETE FROM campaigns WHERE slug = '${slug}';
      UPDATE offers SET manualFulfillment = ${originalMode} WHERE ${offer};
    `);
  }
});
