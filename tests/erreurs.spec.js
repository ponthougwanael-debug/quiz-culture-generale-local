// Mode « Revoir mes erreurs » : les questions ratées sont gardées sur
// l'appareil et reviennent jusqu'à ce qu'on trouve la bonne réponse.
const { test, expect } = require("@playwright/test");
const { jouer, ouvrirTheme, indexBonneReponse, repondre } = require("./outils");

const erreurs = (page) => page.evaluate(() => getMistakes());

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("le bloc n'apparaît qu'une fois des erreurs commises", async ({
  page,
}) => {
  await expect(page.locator("#review-panel")).toBeHidden();
  await ouvrirTheme(page, "Histoire");
  await jouer(page, 7);
  // Trois erreurs : la fin de partie propose de les revoir.
  expect(await erreurs(page)).toHaveLength(3);
  const ratees = await page.evaluate(() =>
    current.questions.slice(7).map((q) => q.q),
  );
  expect((await erreurs(page)).map((q) => q.q)).toEqual(ratees);
  // Chaque erreur garde le thème de son quiz.
  for (const q of await erreurs(page)) expect(q.theme).toBe("Histoire");
  await expect(page.locator("#review")).toBeVisible();
  await page.locator("#home").click();
  await expect(page.locator("#review-panel")).toBeVisible();
  await expect(page.locator("#review-count")).toHaveText(
    "3 questions à revoir",
  );
});

test("un sans-faute ne propose pas de revoir ses erreurs", async ({ page }) => {
  await ouvrirTheme(page, "Sport");
  await jouer(page, 10);
  await expect(page.locator("#review")).toHaveCount(0);
  expect(await erreurs(page)).toEqual([]);
});

test("une erreur corrigée disparaît, une erreur répétée reste", async ({
  page,
}) => {
  await ouvrirTheme(page, "Sciences");
  await jouer(page, 7);
  await page.locator("#review").click();
  await expect(page.locator("#play-view h1")).toBeVisible();
  const quiz = await page.evaluate(() => current);
  expect(quiz.review).toBe(true);
  expect(quiz.questions).toHaveLength(3);
  // Le thème de la question est affiché pendant la révision.
  await expect(page.locator("#play-view .eyebrow")).toHaveText("SCIENCES");
  // Une juste, deux fausses.
  await jouer(page, 1);
  expect(await erreurs(page)).toHaveLength(2);
  await expect(page.locator(".result-card")).toContainText(
    "Il reste 2 questions à revoir.",
  );
  // La révision n'a pas de meilleur score.
  expect(await page.evaluate(() => getBestScore("erreurs"))).toBeNull();
  // Rejouer reprend les erreurs restantes, puis tout juste : plus rien à revoir.
  await page.locator("#replay").click();
  expect(await page.evaluate(() => current.questions.length)).toBe(2);
  await jouer(page, 2);
  await expect(page.locator(".result-card")).toContainText(
    "Plus aucune question à revoir : bravo !",
  );
  await expect(page.locator("#replay")).toHaveCount(0);
  await page.locator("#home").click();
  await expect(page.locator("#review-panel")).toBeHidden();
});

test("bien répondre dans un quiz ordinaire retire l'erreur", async ({
  page,
}) => {
  await ouvrirTheme(page, "Géographie");
  await jouer(page, 9);
  expect(await erreurs(page)).toHaveLength(1);
  // On rejoue le même quiz : la question ratée trouve cette fois sa réponse.
  await page.locator("#replay").click();
  await jouer(page, 10);
  expect(await erreurs(page)).toEqual([]);
});

test("le temps écoulé compte comme une erreur à revoir", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.locator("#timer-toggle").check();
  await ouvrirTheme(page, "Sport");
  const question = await page.evaluate(() => current.questions[0].q);
  await page.clock.runFor(21_000);
  await expect(page.locator("#feedback")).toContainText("Temps écoulé");
  expect((await erreurs(page)).map((q) => q.q)).toEqual([question]);
});

test("« Tout effacer » vide la liste après confirmation", async ({ page }) => {
  await ouvrirTheme(page, "Arts & culture");
  await jouer(page, 8);
  await page.locator("#home").click();
  // Annuler ne change rien.
  await page.locator("#review-clear").click();
  expect(await repondre(page, false)).toBe(
    "Effacer toutes les questions à revoir ?",
  );
  expect(await erreurs(page)).toHaveLength(2);
  await page.locator("#review-clear").click();
  await repondre(page, true);
  // L'effacement suit la fermeture de la fenêtre : on attend qu'il soit fait.
  await expect.poll(() => erreurs(page)).toEqual([]);
  await expect(page.locator("#review-panel")).toBeHidden();
});

test("des erreurs abîmées ou piégées dans le stockage sont sans danger", async ({
  page,
}) => {
  await page.evaluate(() => {
    localStorage.setItem(
      "quizorama-erreurs-v1",
      JSON.stringify([
        null,
        "texte",
        { q: "Sans choix", answer: "A" },
        { q: "Réponse absente", options: ["A", "B"], answer: "C" },
        {
          q: "<img src=x onerror=window.pirate=1>",
          options: ["<b>A</b>", "B"],
          answer: "<b>A</b>",
          theme: { pas: "un texte" },
          fact: 42,
          wiki: ["x"],
        },
      ]),
    );
  });
  await page.reload();
  await expect(page.locator("#review-count")).toHaveText("1 question à revoir");
  await page.locator("#review-start").click();
  await expect(page.locator("#play-view h1")).toHaveText(
    "<img src=x onerror=window.pirate=1>",
  );
  await expect(page.locator("#play-view .eyebrow")).toHaveText("MES ERREURS");
  await page
    .locator(".answer-option")
    .nth(await indexBonneReponse(page))
    .click();
  expect(await page.evaluate(() => window.pirate)).toBeUndefined();
  expect(await erreurs(page)).toEqual([]);
});

test("une donnée illisible dans le stockage ne bloque pas le site", async ({
  page,
}) => {
  await page.evaluate(() =>
    localStorage.setItem("quizorama-erreurs-v1", "{pas du json"),
  );
  await page.reload();
  await expect(page.locator("#review-panel")).toBeHidden();
  await ouvrirTheme(page, "Histoire");
  await jouer(page, 9);
  expect(await erreurs(page)).toHaveLength(1);
});

test("modifier un quiz personnel retire les erreurs des questions changées", async ({
  page,
}) => {
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill("Perso");
  await page.locator("#quiz-theme").selectOption("Sport");
  for (const [i, [q, reponse]] of [
    ["Gardée ?", "Oui"],
    ["Réécrite ?", "Oui"],
  ].entries()) {
    if (i) await page.locator("#add-question").click();
    const bloc = page.locator("#question-list .question-block").nth(i);
    await bloc.locator(".q-text").fill(q);
    await bloc.locator(".q-answer").fill(reponse);
    await bloc.locator(".q-options").fill("Non, Peut-être, Jamais");
  }
  await page.locator("#create-submit").click();
  await page.locator('#community-grid [data-action="play"]').click();
  await jouer(page, 0);
  expect(await erreurs(page)).toHaveLength(2);
  await page.locator("#home").click();
  await page.locator('#community-grid [data-action="edit"]').click();
  await page
    .locator("#question-list .question-block")
    .nth(1)
    .locator(".q-text")
    .fill("Nouvelle question ?");
  await page.locator("#create-submit").click();
  expect((await erreurs(page)).map((q) => q.q)).toEqual(["Gardée ?"]);
});
