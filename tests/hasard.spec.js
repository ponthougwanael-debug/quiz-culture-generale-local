// Questions au hasard (tous thèmes, filtre par niveau) et mode chrono.
const { test, expect } = require("@playwright/test");
const { jouer, indexBonneReponse } = require("./outils");

test.describe("questions au hasard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("dix questions différentes, venues de plusieurs thèmes", async ({
    page,
  }) => {
    await page.locator("#random-start").click();
    await expect(page.locator(".answer-option").first()).toBeVisible();
    const quiz = await page.evaluate(() => current);
    expect(quiz.questions).toHaveLength(10);
    expect(new Set(quiz.questions.map((q) => q.q)).size).toBe(10);
    // Chaque question garde son thème, affiché pendant la partie.
    const themes = new Set(quiz.questions.map((q) => q.theme));
    expect(themes.size).toBeGreaterThan(1);
    await expect(page.locator("#play-view .eyebrow")).toHaveText(
      quiz.questions[0].theme.toUpperCase(),
    );
  });

  test("le niveau choisi filtre les questions", async ({ page }) => {
    await page.locator("#random-level").selectOption("Difficile");
    await page.locator("#random-start").click();
    const ok = await page.evaluate(() => {
      const difficiles = new Set(
        QUIZZES.filter((q) => q.level === "Difficile").flatMap((q) =>
          q.questions.map((x) => x.q),
        ),
      );
      return current.questions.every((q) => difficiles.has(q.q));
    });
    expect(ok).toBe(true);
  });

  test("le meilleur score est gardé, et rejouer tire d'autres questions", async ({
    page,
  }) => {
    await page.locator("#random-start").click();
    await jouer(page, 7);
    const avant = await page.evaluate(() => current.questions.map((q) => q.q));
    await page.locator("#replay").click();
    const apres = await page.evaluate(() => current.questions.map((q) => q.q));
    expect(apres).not.toEqual(avant);
    await page.locator("#quit").click();
    await expect(page.locator("#random-best")).toHaveText(
      "Meilleur score : 7 / 10",
    );
    // Chaque niveau a son propre meilleur score.
    await page.locator("#random-level").selectOption("Facile");
    await expect(page.locator("#random-best")).toBeEmpty();
  });
});

test.describe("mode chrono", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
  });

  test("désactivé par défaut : pas de compte à rebours", async ({ page }) => {
    await expect(page.locator("#timer-toggle")).not.toBeChecked();
    await page.evaluate(() => startQuiz(QUIZZES[0]));
    await expect(page.locator("#timer")).toBeHidden();
    await page.clock.runFor(60_000);
    await expect(page.locator(".answer-option").first()).toBeEnabled();
  });

  test("le temps écoulé compte comme une erreur et montre la réponse", async ({
    page,
  }) => {
    await page.locator("#timer-toggle").check();
    await page.evaluate(() => startQuiz(QUIZZES[0]));
    await expect(page.locator("#timer")).toHaveText("⏱ 20 s");
    await page.clock.runFor(16_000);
    await expect(page.locator("#timer")).toHaveText("⏱ 4 s");
    await expect(page.locator("#timer")).toHaveClass(/urgent/);
    await page.clock.runFor(4_000);
    await expect(page.locator("#feedback")).toContainText("Temps écoulé !");
    await expect(page.locator("#feedback")).toContainText("366");
    await expect(page.locator(".answer-option.correct")).toHaveText(/366/);
    await expect(page.locator(".answer-option.incorrect")).toHaveCount(0);
    await expect(page.locator("#next")).toBeFocused();
    expect(await page.evaluate(() => score)).toBe(0);
    // La question suivante repart pour 20 secondes.
    await page.locator("#next").click();
    await expect(page.locator("#timer")).toHaveText("⏱ 20 s");
  });

  test("répondre arrête le chrono, quitter aussi", async ({ page }) => {
    await page.locator("#timer-toggle").check();
    await page.evaluate(() => startQuiz(QUIZZES[0]));
    await page
      .locator(".answer-option")
      .nth(await indexBonneReponse(page))
      .click();
    await page.clock.runFor(30_000);
    await expect(page.locator("#feedback")).toContainText("Bien joué");
    expect(await page.evaluate(() => score)).toBe(1);
    await page.locator("#next").click();
    await page.locator("#quit").click();
    await expect(page.locator("#app")).toBeVisible();
    expect(await page.evaluate(() => timerId)).toBeNull();
  });

  test("le réglage est retenu d'une visite à l'autre", async ({ page }) => {
    await page.locator("#timer-toggle").check();
    await page.reload();
    await expect(page.locator("#timer-toggle")).toBeChecked();
    await page.locator("#timer-toggle").uncheck();
    await page.reload();
    await expect(page.locator("#timer-toggle")).not.toBeChecked();
  });
});
