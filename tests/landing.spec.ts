import { expect, test, type Locator } from "@playwright/test";

const path = "/co/landing/glowy-care-serum";

test.describe("DailyShop campaign preview", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" });

  test.beforeEach(async ({ page, baseURL }) => {
    await page.context().addCookies([{
      name: "dailyshop_language", value: "fr", url: new URL(path, baseURL).origin,
    }]);
    await page.goto(path);
    await expect(page).toHaveTitle("Glowy Care Serum · DailyShop Colombia");
    await expect(page.locator("html")).toHaveAttribute("lang", "es-CO");
    await expect(page.locator("#inicio")).toHaveAttribute("lang", "es-CO");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Glowy Care Serum");
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toContainText("Todos los derechos reservados.");
  });

  test("calculates every bundle once, preserves selection and only simulates checkout", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", request => {
      if (request.method() !== "GET" || request.url().includes("adcombo.com")) sent.push(request.url());
    });
    const checkout = page.locator("#checkout");
    const sticky = page.locator("#sticky");
    const radios = page.getByRole("radio");
    const more = page.locator("#show-more");
    await expect(sticky).toBeVisible();
    await sticky.getByRole("button").click();
    await expect(checkout).toBeVisible();
    await expect(checkout.locator("[data-total]")).toHaveText("209.000 COP");
    await checkout.locator("#edit").click();
    await expect(radios.first()).toBeFocused();
    await expect(sticky).toBeHidden();
    await expect(radios).toHaveCount(2);
    await more.click();
    await expect(radios).toHaveCount(5);
    const options = [
      ["1 frasco", "169.000 COP", "40.000 COP", "209.000 COP"],
      ["3 frascos", "338.000 COP", "Gratis", "338.000 COP"],
      ["5 frascos", "507.000 COP", "Gratis", "507.000 COP"],
      ["7 frascos", "676.000 COP", "Gratis", "676.000 COP"],
      ["9 frascos", "845.000 COP", "Gratis", "845.000 COP"],
    ];
    for (const [index, [count, price, shipping, total]] of options.entries()) {
      await radios.nth(index).check();
      await expect(page.locator("#shipping")).toHaveText(shipping);
      await expect(page.locator("[data-total]")).toHaveText([total, total, total]);
      await page.locator("#producto [data-buy]").click();
      await expect(checkout.locator("#count")).toHaveText(count + " de 30 ml");
      await expect(checkout.locator("#items")).toHaveText(price);
      await expect(checkout.locator("#fee")).toHaveText(shipping);
      await checkout.locator("#edit").click();
      await expect(radios.nth(index)).toBeFocused();
    }
    await more.click();
    await expect(radios).toHaveCount(3);
    await expect(radios.last()).toBeChecked();
    await page.locator("#faq").scrollIntoViewIfNeeded();
    await expect(sticky).toBeVisible();
    await sticky.getByRole("button").click();
    await expect(checkout.locator("input[readonly]")).toHaveCount(3);
    await page.getByRole("button", { name: "Simular pedido" }).click();
    await expect(checkout.locator("#done-msg")).toHaveText("9 frascos de Glowy Care Serum · 845.000 COP con envío.");
    await page.getByRole("button", { name: "Volver al producto" }).click();
    await expect(checkout).not.toBeVisible();
    await page.locator("header [data-buy]").click();
    await expect(checkout.locator("#review")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(checkout).not.toBeVisible();
    await page.locator("header [data-buy]").click();
    await page.mouse.click(5, 5);
    await expect(checkout).not.toBeVisible();
    expect(sent).toEqual([]);
  });

  test("gallery wraps, swipes and stays synchronized with the zoom dialog", async ({ page }) => {
    async function swipe(target: Locator, from: number, to: number) {
      const point = { identifier: 0, clientY: 150 };
      await target.dispatchEvent("touchstart", { touches: [{ ...point, clientX: from }] });
      await target.dispatchEvent("touchend", { changedTouches: [{ ...point, clientX: to }] });
    }
    const viewer = page.locator("#viewer");
    const thumbs = page.locator("#thumbs button");
    const photo = page.locator("#photo");
    await expect(thumbs).toHaveCount(4);
    await photo.locator('[data-slide="-1"]').click();
    await expect(thumbs.last()).toHaveAttribute("aria-pressed", "true");
    await photo.locator('[data-slide="1"]').click();
    await expect(thumbs.first()).toHaveAttribute("aria-pressed", "true");
    await thumbs.nth(2).click();
    await expect(page.locator("#main-pic")).toHaveAttribute("src", /routine.webp$/);
    await swipe(photo, 60, 180);
    await expect(page.locator("#main-pic")).toHaveAttribute("src", /drop.webp$/);
    await page.locator("#expand").click();
    await expect(viewer).toBeVisible();
    await swipe(viewer, 220, 60);
    await expect(viewer.locator("img")).toHaveAttribute("src", /routine.webp$/);
    await viewer.locator('[data-slide="1"]').click();
    await expect(viewer.locator("img")).toHaveAttribute("src", /serum.png$/);
    await page.keyboard.press("ArrowRight");
    await expect(viewer.locator("img")).toHaveAttribute("src", /hero.webp$/);
    await page.keyboard.press("Escape");
    await expect(viewer).not.toBeVisible();
    await page.locator("#main-pic").click();
    await viewer.locator("[data-close]").click();
    await expect(viewer).not.toBeVisible();
    await thumbs.first().press("ArrowLeft");
    await expect(thumbs.last()).toHaveAttribute("aria-pressed", "true");
  });

  test("responsive menu, independent accordion groups and desktop layout", async ({ page }) => {
    const toggle = page.locator("#hamburger");
    const nav = page.locator("#nav");
    await toggle.click();
    await expect(nav).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    await toggle.click();
    await page.locator("#title").click();
    await expect(nav).toBeHidden();
    await toggle.click();
    await nav.locator('[href="#ingredientes"]').click();
    await expect(nav).toBeHidden();
    await expect(page).toHaveURL(/#ingredientes$/);
    await expect(page.locator("#formula details[open]")).toHaveCount(1);
    await page.locator("#formula summary").nth(1).click();
    await expect(page.locator("#formula details[open] summary")).toHaveText("Niacinamida");
    await page.locator("#questions summary").first().click();
    await expect(page.locator("#questions details[open] p")).toContainText("209.000 COP");
    await page.locator("#questions summary").last().click();
    await expect(page.locator("#questions details[open] p")).toContainText("338.000 COP");
    await expect(page.locator("#formula details[open]")).toHaveCount(1);
    await expect(page.locator("header").getByRole("link", { name: "DailyShop." })).toHaveAttribute("href", "/");
    for (const width of [360, 380, 390, 430, 768, 850, 851, 1050, 1051, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(nav).toBeVisible({ visible: width > 850 });
      await expect(toggle).toBeVisible({ visible: width <= 850 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.locator("#producto [data-buy]").click();
    await expect(page.locator("#checkout")).toBeVisible();
    await page.locator("#checkout > [data-close]").click();
    await expect(page.locator("#checkout")).not.toBeVisible();
    await page.getByRole("contentinfo").getByRole("link", { name: "Privacidad", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacidad");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "es-CO");
    await page.getByRole("contentinfo").getByRole("link", { name: "DailyShop Africa, inicio" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });
});
