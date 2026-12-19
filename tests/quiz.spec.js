// Quiz préconçus : contenu, déroulement, mélange, scores et liens Wikipédia.
const { test, expect } = require("@playwright/test");
const { indexBonneReponse, jouer, ouvrirTheme } = require("./outils");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("les données des quiz sont cohérentes", async ({ page }) => {
  const problemes = await page.evaluate(() => {
    const erreurs = [];
    const vues = new Set();
    for (const t of THEME_INFO) {
      if (QUIZZES.filter((q) => q.theme === t.name).length < 1)
        erreurs.push(`thème sans quiz : ${t.name}`);
    }
    for (const quiz of QUIZZES) {
      if (!THEME_INFO.some((t) => t.name === quiz.theme))
        erreurs.push(`${quiz.id} : thème inconnu`);
      if (!LEVELS.includes(quiz.level))
        erreurs.push(`${quiz.id} : niveau inconnu`);
      for (const q of quiz.questions) {
        if (q.options.length !== 4) erreurs.push(`4 choix attendus : ${q.q}`);
        if (!q.options.includes(q.answer))
          erreurs.push(`réponse absente des choix : ${q.q}`);
        if (
          new Set(q.options.map((o) => o.toLowerCase())).size !==
          q.options.length
        )
          erreurs.push(`choix en double : ${q.q}`);
        if (vues.has(q.q)) erreurs.push(`question en double : ${q.q}`);
        if (!q.fact || !q.wiki)
          erreurs.push(`explication ou sujet Wikipédia manquant : ${q.q}`);
        vues.add(q.q);
      }
    }
    if (new Set(QUIZZES.map((q) => q.id)).size !== QUIZZES.length)
      erreurs.push("identifiants de quiz en double");
    return erreurs;
  });
  expect(problemes).toEqual([]);
});

test("les textes des quiz sont relus : typographie et répétitions", async ({
  page,
}) => {
  const problemes = await page.evaluate(() => {
    const erreurs = [];
    // Mots outils qui ne devraient pas revenir deux fois dans une même
    // explication (ex. « depuis le sommet… depuis 1931 »).
    const motsOutils = ["depuis", "pendant", "avant", "après", "lors"];
    for (const quiz of QUIZZES) {
      for (const q of quiz.questions) {
        const textes = [q.q, q.fact, ...q.options];
        for (const t of textes) {
          if (t.includes("'")) erreurs.push(`apostrophe droite : ${t}`);
          if (/\s{2,}/.test(t) || t !== t.trim())
            erreurs.push(`espaces en trop : ${t}`);
        }
        if (!/\?$/.test(q.q)) erreurs.push(`question sans « ? » : ${q.q}`);
        if (!/[.!]$/.test(q.fact))
          erreurs.push(`explication sans point final : ${q.fact}`);
        const mots = q.fact.toLowerCase().match(/\p{L}+/gu) || [];
        for (const m of motsOutils)
          if (mots.filter((x) => x === m).length > 1)
            erreurs.push(`« ${m} » répété : ${q.fact}`);
      }
    }
    return erreurs;
  });
  expect(problemes).toEqual([]);
});

test("six thèmes, chacun avec trois quiz de dix questions", async ({
  page,
}) => {
  await expect(page.locator(".theme-card")).toHaveCount(6);
  await expect(
    page.locator('.theme-card[data-theme="Culture générale"]'),
  ).toBeVisible();
  const parTheme = await page.evaluate(() =>
    THEME_INFO.map((t) =>
      QUIZZES.filter((q) => q.theme === t.name).map((q) => q.questions.length),
    ),
  );
  for (const quiz of parTheme) expect(quiz).toEqual([10, 10, 10]);
  // Un quiz de chaque niveau, du plus facile au plus difficile.
  const niveaux = await page.evaluate(() =>
    THEME_INFO.map((t) =>
      QUIZZES.filter((q) => q.theme === t.name).map((q) => q.level),
    ),
  );
  for (const n of niveaux) expect(n).toEqual(["Facile", "Moyen", "Difficile"]);
  // Le niveau est affiché sur la carte du quiz.
  await page.locator('.theme-card[data-theme="Sport"]').click();
  await expect(page.locator("#play-view .quiz-count")).toHaveText([
    "10 questions · Facile",
    "10 questions · Moyen",
    "10 questions · Difficile",
  ]);
});

test("chaque quiz se joue jusqu'au bout", async ({ page }) => {
  const ids = await page.evaluate(() => QUIZZES.map((q) => q.id));
  for (const id of ids) {
    await page.evaluate(
      (id) => startQuiz(QUIZZES.find((q) => q.id === id)),
      id,
    );
    await jouer(page, 10);
    await expect(page.locator(".result-score"), `quiz ${id}`).toHaveText(
      "10 / 10",
    );
  }
});

test("un thème propose le choix entre ses quiz, aussi au clavier", async ({
  page,
}) => {
  await page.locator('.theme-card[data-theme="Culture générale"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#play-view .quiz-card h3")).toHaveText([
    "Le grand mélange",
    "Le saviez-vous ?",
    "Pour les fins connaisseurs",
  ]);
  await page.locator("#play-view .card-link").nth(1).focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => current.id)).toBe("general-2");
});

test("la bonne réponse change de place d'une partie à l'autre", async ({
  page,
}) => {
  const positions = new Set();
  for (let i = 0; i < 15; i++) {
    await page.evaluate(() => startQuiz(QUIZZES[1]));
    positions.add(await indexBonneReponse(page));
  }
  expect(positions.size).toBeGreaterThanOrEqual(3);
});

test("une réponse affiche la correction et l'explication", async ({ page }) => {
  await ouvrirTheme(page, "Histoire");
  const juste = await indexBonneReponse(page);
  await page
    .locator(".answer-option")
    .nth((juste + 1) % 4)
    .click();
  await expect(page.locator(".answer-option.correct")).toHaveCount(1);
  await expect(page.locator(".answer-option.incorrect")).toHaveCount(1);
  await expect(page.locator("#feedback")).toContainText("Pas tout à fait.");
  await expect(page.locator(".answer-option").first()).toBeDisabled();
});

test("le meilleur score est enregistré, conservé et affiché", async ({
  page,
}) => {
  const carte = page.locator('.theme-card[data-theme="Histoire"]');
  await expect(carte).toContainText("3 quiz");
  await expect(carte).not.toContainText("joué");

  await ouvrirTheme(page, "Histoire");
  await jouer(page, 2);
  await expect(page.locator(".result-card")).toContainText(
    "Premier score enregistré",
  );

  await page.locator("#replay").click();
  await jouer(page, 1);
  await expect(page.locator(".result-card")).toContainText(
    "Votre meilleur score : 2 / 10",
  );

  await page.locator("#replay").click();
  await jouer(page, 10);
  await expect(page.locator(".result-card")).toContainText(
    "Nouveau record ! Votre ancien meilleur score était de 2 / 10",
  );

  await page.locator("#home").click();
  await expect(carte).toContainText("3 quiz · 1 joué");
  await page.reload();
  await carte.click();
  await expect(page.locator("#play-view .quiz-card").first()).toContainText(
    "Meilleur score : 10 / 10",
  );
});

test("les liens Wikipédia portent sur le sujet de chaque question", async ({
  page,
}) => {
  await ouvrirTheme(page, "Sport");
  await jouer(page, 0);
  const liens = page.locator(".result-wikipedia a");
  await expect(liens).toHaveCount(10);
  await expect(liens.first()).toContainText("Football");
  const href = await liens.first().getAttribute("href");
  expect(href).toBe("https://fr.wikipedia.org/w/index.php?search=Football");
  await expect(liens.first()).toHaveAttribute("rel", "noopener noreferrer");
});

test("on peut jouer au clavier : 1 à 4 ou A à D, puis Entrée", async ({
  page,
}) => {
  await ouvrirTheme(page, "Histoire");
  await expect(page.locator(".keyboard-hint")).toContainText(
    "touches 1 à 4 ou A à D",
  );
  // Bonne réponse avec un chiffre.
  const juste = await indexBonneReponse(page);
  await page.keyboard.press(String(juste + 1));
  await expect(page.locator("#feedback")).toHaveClass(/ok/);
  // Une autre touche ne change plus la réponse donnée.
  await page.keyboard.press(String(((juste + 1) % 4) + 1));
  await expect(page.locator(".answer-option.incorrect")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(page.locator(".progress-label")).toContainText("2 / 10");
  // Mauvaise réponse avec une lettre (minuscule acceptée).
  const fausse = ((await indexBonneReponse(page)) + 1) % 4;
  await page.keyboard.press(String.fromCharCode(97 + fausse));
  await expect(page.locator("#feedback")).toHaveClass(/no/);
  await page.keyboard.press("Enter");
  await expect(page.locator(".progress-label")).toContainText("3 / 10");
  expect(await page.evaluate(() => score)).toBe(1);
  // Une touche hors des choix (E, 5) ou avec Ctrl ne fait rien.
  for (const touche of ["e", "5", "Control+a"])
    await page.keyboard.press(touche);
  await expect(page.locator("#feedback")).toHaveText("");
});

test("les raccourcis ne gênent pas la saisie dans la fenêtre de création", async ({
  page,
}) => {
  await ouvrirTheme(page, "Histoire");
  await page.locator(".topbar .brand").click();
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").pressSequentially("Abc 12");
  await expect(page.locator("#quiz-title")).toHaveValue("Abc 12");
});
