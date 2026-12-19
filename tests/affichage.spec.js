// Affichage général, polices et politique de sécurité (CSP).
const { test, expect } = require("@playwright/test");

test("la page se charge sans erreur ni violation de la politique de sécurité", async ({
  page,
}) => {
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") erreurs.push(m.text());
  });
  await page.goto("/");
  await expect(page.locator(".theme-card")).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  expect(erreurs).toEqual([]);
});

test("les polices du site sont chargées depuis le site lui-même", async ({
  page,
}) => {
  const requetesExternes = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1")) requetesExternes.push(r.url());
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  // Les deux polices doivent être réellement téléchargées et utilisables.
  const chargees = await page.evaluate(() =>
    [...document.fonts]
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replace(/"/g, ""))
      .sort(),
  );
  expect(chargees).toEqual(["DM Sans", "Space Grotesk"]);
  // « 100 % local » : aucune requête vers un autre site (Google Fonts, etc.).
  expect(requetesExternes).toEqual([]);
});

test("aucun style en ligne bloqué par la politique de sécurité pendant une partie", async ({
  page,
}) => {
  const erreurs = [];
  page.on("console", (m) => {
    if (m.type() === "error") erreurs.push(m.text());
  });
  await page.goto("/");
  await page.locator('.theme-card[data-theme="Sciences"]').click();
  await page.locator("#play-view .quiz-card").first().click();
  await page.locator(".answer-option").first().click();
  await page.locator("#next").click();
  // La barre de progression et les couleurs des thèmes sont bien appliquées.
  await expect(page.locator(".progress-fill")).toHaveAttribute(
    "style",
    "width: 10%;",
  );
  await page.locator("#quit").click();
  await expect(page.locator(".theme-card").first()).toHaveCSS(
    "background-color",
    "rgb(232, 230, 255)",
  );
  expect(erreurs).toEqual([]);
});

test("les listes de thèmes reprennent les thèmes de data.js", async ({
  page,
}) => {
  await page.goto("/");
  const themes = await page.evaluate(() => THEME_INFO.map((t) => t.name));
  await expect(page.locator("#community-theme option")).toHaveText([
    "Tous les thèmes",
    ...themes,
  ]);
  await expect(page.locator("#quiz-theme option")).toHaveText(themes);
});

test("un nouveau message repart pour une durée complète", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.evaluate(() => showToast("Premier"));
  await page.clock.runFor(2000);
  await page.evaluate(() => showToast("Second"));
  // L'ancienne minuterie ne doit pas masquer le second message trop tôt.
  await page.clock.runFor(3000);
  await expect(page.locator("#toast")).toHaveClass(/show/);
  await expect(page.locator("#toast")).toHaveText("Second");
  await page.clock.runFor(1500);
  await expect(page.locator("#toast")).not.toHaveClass(/show/);
});

test("un message reste affiché le temps d'être lu", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  const toast = page.locator("#toast");
  // Un message court reste 4 secondes.
  await page.evaluate(() => showToast("Court."));
  await page.clock.runFor(3500);
  await expect(toast).toHaveClass(/show/);
  await page.clock.runFor(1000);
  await expect(toast).not.toHaveClass(/show/);
  // Un long message reste plus longtemps, sans dépasser 10 secondes.
  await page.evaluate(() =>
    showToast(
      "Quiz partagé non ouvert : enregistrez ou fermez d’abord votre quiz, puis rouvrez le lien.",
    ),
  );
  await page.clock.runFor(6000);
  await expect(toast).toHaveClass(/show/);
  await page.clock.runFor(4100);
  await expect(toast).not.toHaveClass(/show/);
});

test("l'icône du site est déclarée et servie", async ({ page, request }) => {
  await page.goto("/");
  for (const [rel, type] of [
    ["icon", "image/svg+xml"],
    ["apple-touch-icon", "image/png"],
  ]) {
    const href = await page.locator(`link[rel="${rel}"]`).getAttribute("href");
    const reponse = await request.get(href);
    expect(reponse.ok(), href).toBe(true);
    expect(reponse.headers()["content-type"]).toBe(type);
  }
});

test("la description et l'aperçu de partage sont complets", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const meta = (attr, nom) =>
    page.locator(`meta[${attr}="${nom}"]`).getAttribute("content");
  const description = await meta("name", "description");
  // Longueur conseillée pour les moteurs de recherche.
  expect(description.length).toBeGreaterThan(50);
  expect(description.length).toBeLessThanOrEqual(160);
  expect(await meta("property", "og:description")).toBe(description);
  expect(await meta("property", "og:title")).toBe(await page.title());
  expect(await meta("name", "twitter:card")).toBe("summary_large_image");

  // Adresses complètes, sur le même site que la page canonique.
  const site = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(site).toMatch(/^https:\/\/[^/]+\/$/);
  expect(await meta("property", "og:url")).toBe(site);
  const image = await meta("property", "og:image");
  expect(image.startsWith(site)).toBe(true);

  // L'image existe bien sur ce site, au format annoncé.
  const reponse = await request.get(new URL(image).pathname);
  expect(reponse.ok()).toBe(true);
  expect(reponse.headers()["content-type"]).toBe("image/png");
  const png = await reponse.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
    Number(await meta("property", "og:image:width")),
    Number(await meta("property", "og:image:height")),
  ]);
});
