// Parcours complets sur téléphone (projet « mobile » de playwright.config.js) :
// toucher plutôt que cliquer, petit écran, clavier virtuel.
const { test, expect } = require("@playwright/test");
const { indexBonneReponse, remplirQuestion } = require("./outils");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("jouer un quiz entier au toucher, puis revoir ses erreurs", async ({
  page,
}) => {
  await page.locator('.theme-card[data-theme="Géographie"]').tap();
  await page.locator("#play-view .card-link").first().tap();
  for (let i = 0; i < 10; i++) {
    const juste = await indexBonneReponse(page);
    // Une erreur sur la première question, le reste juste.
    const choix = i === 0 ? (juste + 1) % 4 : juste;
    const bouton = page.locator(".answer-option").nth(choix);
    await expect(bouton).toBeInViewport();
    await bouton.tap();
    await page.locator("#next").tap();
  }
  await expect(page.locator(".result-score")).toHaveText("9 / 10");
  await page.locator("#review").tap();
  await expect(page.locator(".progress-label")).toContainText("1 / 1");
  await page
    .locator(".answer-option")
    .nth(await indexBonneReponse(page))
    .tap();
  await page.locator("#next").tap();
  await expect(page.locator(".result-card")).toContainText(
    "Plus aucune question à revoir",
  );
  // Le rappel des raccourcis clavier n'a pas sa place sur un écran tactile.
  await page.locator("#home").tap();
  await page.locator("#random-start").tap();
  await expect(page.locator(".keyboard-hint")).toBeHidden();
});

test("créer un quiz sur téléphone, puis y jouer", async ({ page }) => {
  await page.locator("#create-open").tap();
  await page.locator("#quiz-title").fill("Sur mobile");
  await page.locator("#quiz-theme").selectOption("Sport");
  await remplirQuestion(page, 0, {
    q: "Combien de joueurs au volley ?",
    reponse: "6",
    autres: "5, 7, 9",
  });
  // Le bouton d'enregistrement reste accessible dans la fenêtre.
  await page.locator("#create-submit").scrollIntoViewIfNeeded();
  await page.locator("#create-submit").tap();
  await expect(page.locator("#create-dialog")).toBeHidden();
  await page.locator('#community-grid [data-action="play"]').tap();
  await expect(page.locator("#play-view h1")).toHaveText(
    "Combien de joueurs au volley ?",
  );
  // Aucun débordement horizontal pendant la partie.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
