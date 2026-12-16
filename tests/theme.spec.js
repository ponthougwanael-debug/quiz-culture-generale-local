const { test, expect } = require("@playwright/test");

const theme = (page) => page.locator("html").getAttribute("data-theme");

test("à la première visite, le site suit le réglage de l'appareil", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await theme(page)).toBe("sombre");
  await expect(page.getByLabel("Style du site")).toHaveValue("auto");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "clair");
});

test("le style choisi est gardé après rechargement", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByLabel("Style du site").selectOption("rose");
  await page.reload();
  expect(await theme(page)).toBe("rose");
  await expect(page.getByLabel("Style du site")).toHaveValue("rose");
});

test("une valeur enregistrée inconnue est ignorée", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("quizorama-theme-v1", "<img>"),
  );
  await page.goto("/");
  expect(await theme(page)).toBe("clair");
  await expect(page.getByLabel("Style du site")).toHaveValue("auto");
});

test("contraste élevé : fond noir et réponses marquées par un symbole", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Style du site").selectOption("contraste");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
  await page.locator("#random-start").click();
  await page.locator(".answer-option").first().click();
  const marque = await page
    .locator(".answer-option.correct")
    .evaluate((el) => getComputedStyle(el, "::after").content);
  expect(marque).toContain("✓");
});

test("contraste élevé : les réponses restent lisibles après le choix", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Style du site").selectOption("contraste");
  await page.locator("#random-start").click();
  await page.locator(".answer-option").first().click();
  for (const reponse of await page.locator(".answer-option").all())
    await expect(reponse).toHaveCSS("color", "rgb(255, 255, 255)");
});
