// Navigation pendant une partie : logo, menu, boutons et bouton « Précédent ».
const { test, expect } = require("@playwright/test");
const { ouvrirTheme } = require("./outils");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("le logo ramène à l'accueil pendant une partie", async ({ page }) => {
  await ouvrirTheme(page, "Sciences");
  await page.locator(".topbar .brand").click();
  await expect(page.locator("#theme-grid")).toBeVisible();
  await expect(page.locator("#play-view")).toBeHidden();
});

test("le lien « Communauté » fonctionne pendant une partie", async ({
  page,
}) => {
  await ouvrirTheme(page, "Sciences");
  await page.locator('a.nav-link[href="#communaute"]').click();
  await expect(page.locator("#community-grid")).toBeInViewport();
});

test("le bouton « Précédent » du navigateur ramène à l'accueil", async ({
  page,
}) => {
  await ouvrirTheme(page, "Géographie");
  await page.goBack();
  await expect(page.locator("#theme-grid")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
});

test("« Quitter le quiz » ramène à l'accueil sans laisser d'étape dans l'historique", async ({
  page,
}) => {
  const avant = await page.evaluate(() => history.length);
  await ouvrirTheme(page, "Géographie");
  await page.locator("#quit").click();
  await expect(page.locator("#theme-grid")).toBeVisible();
  await ouvrirTheme(page, "Géographie");
  await page.locator("#quit").click();
  await expect(page.locator("#theme-grid")).toBeVisible();
  // Une seule étape ajoutée au total, réutilisée à chaque partie.
  expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(
    avant + 1,
  );
});

test("« Retour à l'accueil » depuis l'écran de choix d'un thème", async ({
  page,
}) => {
  await page.locator('.theme-card[data-theme="Sport"]').click();
  await page.locator("#back-home").click();
  await expect(page.locator("#theme-grid")).toBeVisible();
});
