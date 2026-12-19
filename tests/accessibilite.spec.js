// Accessibilité : vrais boutons, focus après chaque changement d'écran,
// barre de progression annoncée, et fenêtre de création qui ne perd rien.
const { test, expect } = require("@playwright/test");
const { repondre } = require("./outils");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("les thèmes et les quiz à choisir sont de vrais boutons", async ({
  page,
}) => {
  await expect(page.locator(".theme-card")).toHaveCount(6);
  for (const carte of await page.locator(".theme-card").all())
    expect(await carte.evaluate((el) => el.tagName)).toBe("BUTTON");
  await page.getByRole("button", { name: /Histoire/ }).click();
  await expect(
    page.getByRole("button", { name: "Petite histoire du monde" }),
  ).toBeVisible();
  // Toute la carte reste cliquable, pas seulement le titre.
  const carte = page.locator("#play-view .quiz-card").first();
  const boite = await carte.boundingBox();
  await page.mouse.click(boite.x + 12, boite.y + boite.height - 12);
  await expect(page.locator(".answer-option").first()).toBeVisible();
});

test("chaque écran de jeu place le focus sur son titre", async ({ page }) => {
  // Toute la vue n'est plus une zone « live », qui relisait tout l'écran.
  await expect(page.locator("#play-view")).not.toHaveAttribute("aria-live");
  await page.locator('.theme-card[data-theme="Sport"]').click();
  await expect(page.locator("#play-view h1")).toBeFocused();
  await page.locator("#play-view .card-link").first().focus();
  await page.keyboard.press("Enter");
  const titre = page.locator("#play-view h1");
  await expect(titre).toBeFocused();
  await expect(titre).toHaveText(
    await page.evaluate(() => current.questions[0].q),
  );
  // Tab mène ensuite aux réponses.
  await page.keyboard.press("Tab");
  await expect(page.locator(".answer-option").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#feedback")).not.toBeEmpty();
  await page.locator("#next").click();
  await expect(page.locator("#play-view h1")).toBeFocused();
});

test("la progression est annoncée comme une barre de progression", async ({
  page,
}) => {
  await page.evaluate(() => startQuiz(QUIZZES[0]));
  const barre = page.getByRole("progressbar");
  await expect(barre).toHaveAttribute("aria-valuenow", "0");
  await expect(barre).toHaveAttribute("aria-valuemax", "10");
  await expect(barre).toHaveAttribute("aria-valuetext", "Question 1 sur 10");
  await page.locator(".answer-option").first().click();
  await page.locator("#next").click();
  await expect(barre).toHaveAttribute("aria-valuetext", "Question 2 sur 10");
});

test.describe("fermer la fenêtre de création", () => {
  const fenetre = (page) => page.locator("#create-dialog");

  test("sans modification, elle se ferme sans question", async ({ page }) => {
    await page.locator("#create-open").click();
    await page.locator("#create-close").click();
    await expect(fenetre(page)).toBeHidden();
    await page.locator("#create-open").click();
    await page.keyboard.press("Escape");
    await expect(fenetre(page)).toBeHidden();
    await expect(page.locator("#ask-dialog")).toBeHidden();
  });

  test("avec des modifications, elle demande confirmation", async ({
    page,
  }) => {
    await page.locator("#create-open").click();
    await page.locator("#quiz-title").fill("Mon brouillon");

    // Refuser (bouton ×, touche Échap, clic sur le fond) : tout reste.
    await page.locator("#create-close").click();
    expect(await repondre(page, false)).toContain("Fermer sans enregistrer");
    await expect(fenetre(page)).toBeVisible();
    await page.locator("#quiz-title").focus();
    await page.keyboard.press("Escape");
    await repondre(page, false);
    await expect(fenetre(page)).toBeVisible();
    await page.mouse.click(5, 5); // fond assombri
    await repondre(page, false);
    await expect(fenetre(page)).toBeVisible();
    await expect(page.locator("#quiz-title")).toHaveValue("Mon brouillon");
    // Échap dans la question elle-même revient aussi à refuser.
    await page.locator("#create-close").click();
    await expect(page.locator("#ask-dialog")).toBeVisible();
    await expect(page.locator("#ask-cancel")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#ask-dialog")).toBeHidden();
    await expect(fenetre(page)).toBeVisible();

    // Accepter : la fenêtre se ferme.
    await page.locator("#create-close").click();
    await repondre(page, true);
    await expect(fenetre(page)).toBeHidden();
  });

  test("modifier un quiz sans rien changer ne demande rien", async ({
    page,
  }) => {
    await page.evaluate(() => {
      saveCommunity([
        {
          id: "brouillon",
          title: "Déjà là",
          theme: "Sport",
          questions: [
            { q: "Question ?", options: ["A", "B", "C"], answer: "A" },
          ],
        },
      ]);
      renderCommunity();
    });
    await page.locator('[data-action="edit"]').click();
    await page.locator("#create-close").click();
    await expect(fenetre(page)).toBeHidden();
    await expect(page.locator("#ask-dialog")).toBeHidden();
  });
});

test("le réglage « réduire les animations » est respecté", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const carte = page.locator('.theme-card[data-theme="Sport"]');
  await carte.hover();
  await expect(carte).toHaveCSS("transform", "none");
  await expect(carte).toHaveCSS("transition-duration", "0s");
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  expect(await page.evaluate(() => scrollBehavior())).toBe("auto");
  // Sans ce réglage, les animations restent.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
  expect(await page.evaluate(() => scrollBehavior())).toBe("smooth");
});
