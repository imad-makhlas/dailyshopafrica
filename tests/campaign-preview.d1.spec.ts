import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { testAdmin } from "../playwright.d1.config";

test("an admin can save a V2 draft and simulate its packs privately", async ({ page, browser, baseURL }) => {
  const slug = `v2-studio-${randomUUID()}`;
  page.setDefaultTimeout(20_000);
  await page.goto("/admin?section=campaigns");
  await page.getByLabel("Identifiant", { exact: true }).fill(testAdmin.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(testAdmin.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.getByRole("link", { name: "Pages de campagne", exact: true }).click();
  let saved = false;
  try {
    await page.locator('select[name="offerId"]').selectOption({ label: "Casque sans fil Studio · CI" });
    await page.getByLabel("Slug de campagne").fill(slug);
    await page.locator('select[name="layout"]').selectOption("PREVIEW_V2");
    await page.getByLabel("Titre", { exact: true }).fill("Casque Studio");
    await page.getByLabel("Texte d’introduction").fill("Un casque pour écouter votre musique au quotidien.");
    await page.getByLabel("Texte du bouton").fill("Commander");
    await page.getByLabel("Mode de paiement affiché").fill("Paiement à la réception");
    await page.getByLabel("Livraison du premier pack").fill("2500");
    await page.getByLabel("Autres packs").fill("2 | 44000 | 0");
    await page.getByLabel("Champs fictifs").fill("Nom complet | Client de démonstration\nVille | Abidjan");
    await page.getByLabel("Caractéristiques (titre | texte)").fill("Format | Sans fil");
    await expect(page.getByLabel("Publiée", { exact: true })).toBeHidden();
    await page.getByRole("button", { name: "Enregistrer" }).click();

    const link = page.getByRole("link", { name: "Prévisualiser la landing V2" });
    await expect(link).toBeVisible();
    saved = true;
    const preview = await link.getAttribute("href");
    expect(preview).toMatch(/^\/admin\/campaigns\/[^/]+\/preview$/);
    if (!preview) throw new Error("Aperçu manquant");
    await page.goto(preview);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Casque Studio");
    await expect(page.getByText("Sans fil", { exact: true })).toBeVisible();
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
      expect((await guest.request.get(`/ci/landing/${slug}`)).status()).toBe(404);
    } finally {
      await guest.close();
    }
  } finally {
    if (saved) execFileSync(process.execPath, [
      "node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", "--env", "local", "--local",
      "--persist-to", ".wrangler/d1-test-state", "--command", `DELETE FROM campaigns WHERE slug = '${slug}'`,
    ], { encoding: "utf8", timeout: 120_000 });
  }
});
