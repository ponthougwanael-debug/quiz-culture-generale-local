// « Mes quiz » : création, recherche, modification, suppression, robustesse.
const { test, expect } = require("@playwright/test");
const {
  jouer,
  remplirQuestion,
  repondre,
  quizEnregistres,
} = require("./outils");

const blocs = (page) => page.locator("#question-list .question-block");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

async function creerQuiz(page, titre, theme, questions) {
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill(titre);
  await page.locator("#quiz-theme").selectOption(theme);
  for (const [i, q] of questions.entries()) {
    if (i > 0) await page.locator("#add-question").click();
    await remplirQuestion(page, i, q);
  }
  await page.locator("#create-submit").click();
  await expect(page.locator("#create-dialog")).toBeHidden();
}

test("créer un quiz de plusieurs questions puis y jouer", async ({ page }) => {
  await page.locator("#create-open").click();
  await expect(blocs(page)).toHaveCount(1);
  await expect(page.locator(".remove-question")).toBeHidden();
  await page.locator("#quiz-title").fill("Mon quiz");
  await page.locator("#quiz-theme").selectOption("Sciences");
  await remplirQuestion(page, 0, {
    q: "Planète rouge ?",
    reponse: "Mars",
    autres: "Vénus, Jupiter",
    explication: "À cause de l’oxyde de fer.",
  });
  await page.locator("#add-question").click();
  await page.locator("#add-question").click();
  await expect(blocs(page)).toHaveCount(3);
  await expect(page.locator("#question-list legend")).toHaveText([
    "Question 1",
    "Question 2",
    "Question 3",
  ]);
  await expect(
    page.locator("#question-list .question-block").nth(2).locator(".q-text"),
  ).toBeFocused();
  await remplirQuestion(page, 1, {
    q: "À retirer",
    reponse: "X",
    autres: "Y, Z",
  });
  await remplirQuestion(page, 2, {
    q: "Combien de pattes a une araignée ?",
    reponse: "8",
    autres: "6, 10, 12",
  });
  await page.locator(".remove-question").nth(1).click();
  await expect(page.locator("#question-list legend")).toHaveText([
    "Question 1",
    "Question 2",
  ]);
  await page.locator("#create-submit").click();

  const [quiz] = await quizEnregistres(page);
  expect(quiz.title).toBe("Mon quiz");
  expect(quiz.theme).toBe("Sciences");
  expect(quiz.questions.map((q) => q.q)).toEqual([
    "Planète rouge ?",
    "Combien de pattes a une araignée ?",
  ]);
  expect(quiz.questions[0].fact).toBe("À cause de l’oxyde de fer.");
  expect(quiz.questions[1].fact).toBe("La bonne réponse est : 8");
  await expect(page.locator("#community-grid")).toContainText("2 questions");

  await page.locator("#community-grid .card-play").click();
  await expect(page.locator(".progress-label")).toHaveText("1 / 2");
  await jouer(page, 2);
  await page.locator("#home").click();
  await expect(page.locator("#community-grid")).toContainText(
    "Meilleur score : 2 / 2",
  );
});

test("les erreurs s'affichent dans le formulaire, sur le bon champ", async ({
  page,
}) => {
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill("Erreurs");
  await remplirQuestion(page, 0, { q: "Q1 ?", reponse: "A", autres: "B, C" });
  await page.locator("#add-question").click();
  await remplirQuestion(page, 1, { q: "Q2 ?", reponse: "8", autres: "6, 8" });
  await page.locator("#create-submit").click();
  await expect(page.locator("#form-error")).toBeVisible();
  await expect(page.locator("#form-error")).toHaveText(
    /^Question 2 : ajoutez au moins deux autres réponses/,
  );
  await expect(blocs(page).nth(1).locator(".q-options")).toBeFocused();
  expect(await quizEnregistres(page)).toEqual([]);
});

test("plus de trois autres réponses : erreur au lieu d'une suppression silencieuse", async ({
  page,
}) => {
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill("Planètes");
  await remplirQuestion(page, 0, {
    q: "Planète rouge ?",
    reponse: "Mars",
    autres: "Vénus, Jupiter, Mercure, Saturne, Neptune",
  });
  await page.locator("#create-submit").click();
  await expect(page.locator("#form-error")).toHaveText(
    "Question 1 : indiquez trois autres réponses au maximum (vous en avez saisi 5).",
  );
  await expect(blocs(page).nth(0).locator(".q-options")).toBeFocused();
  expect(await quizEnregistres(page)).toEqual([]);

  // Les doublons ne comptent pas : 3 réponses distinctes, c'est accepté.
  await blocs(page)
    .nth(0)
    .locator(".q-options")
    .fill("Vénus, Jupiter, Mercure, vénus, Mars");
  await page.locator("#create-submit").click();
  await expect(page.locator("#create-dialog")).toBeHidden();
  const [quiz] = await quizEnregistres(page);
  expect(quiz.questions[0].options).toEqual([
    "Mars",
    "Vénus",
    "Jupiter",
    "Mercure",
  ]);
});

test("les réponses en double ou égales à la bonne réponse sont retirées", async ({
  page,
}) => {
  await creerQuiz(page, "Doublons", "Sciences", [
    {
      q: "Planète rouge ?",
      reponse: "Mars",
      autres: "Vénus, vénus, MARS, Jupiter",
    },
  ]);
  const [quiz] = await quizEnregistres(page);
  expect(quiz.questions[0].options).toEqual(["Mars", "Vénus", "Jupiter"]);
});

test("modifier un quiz : formulaire prérempli et meilleur score géré", async ({
  page,
}) => {
  await creerQuiz(page, "Mon quiz", "Sciences", [
    {
      q: "Planète rouge ?",
      reponse: "Mars",
      autres: "Vénus, Jupiter",
      explication: "Oxyde de fer.",
    },
    { q: "Pattes d’araignée ?", reponse: "8", autres: "6, 10" },
  ]);
  await page.locator("#community-grid .card-play").click();
  await jouer(page, 2);
  await page.locator("#home").click();

  await page.locator('#community-grid [data-action="edit"]').click();
  await expect(page.locator("#create-heading")).toHaveText("Modifier le quiz");
  await expect(page.locator("#quiz-title")).toHaveValue("Mon quiz");
  await expect(page.locator("#quiz-theme")).toHaveValue("Sciences");
  await expect(blocs(page)).toHaveCount(2);
  await expect(blocs(page).nth(0).locator(".q-options")).toHaveValue(
    "Vénus, Jupiter",
  );
  await expect(blocs(page).nth(0).locator(".q-fact")).toHaveValue(
    "Oxyde de fer.",
  );
  await expect(blocs(page).nth(1).locator(".q-fact")).toHaveValue("");

  // Renommer seulement : le meilleur score est conservé.
  await page.locator("#quiz-title").fill("Mon quiz renommé");
  await page.locator("#create-submit").click();
  expect((await quizEnregistres(page)).map((q) => q.title)).toEqual([
    "Mon quiz renommé",
  ]);
  await expect(page.locator("#community-grid")).toContainText(
    "Meilleur score : 2 / 2",
  );

  // Ajouter une question : l'ancien score n'a plus de sens et est effacé.
  await page.locator('#community-grid [data-action="edit"]').click();
  await page.locator("#add-question").click();
  await remplirQuestion(page, 2, {
    q: "Capitale du Japon ?",
    reponse: "Tokyo",
    autres: "Kyoto, Osaka",
  });
  await page.locator("#create-submit").click();
  await expect(page.locator("#community-grid")).toContainText("3 questions");
  await expect(page.locator("#community-grid")).not.toContainText(
    "Meilleur score",
  );

  // « Créer un quiz » repart d'un formulaire vierge.
  await page.locator("#create-open").click();
  await expect(page.locator("#create-heading")).toHaveText("Créer un quiz");
  await expect(page.locator("#quiz-title")).toHaveValue("");
  await expect(blocs(page)).toHaveCount(1);
});

test("supprimer un quiz demande confirmation", async ({ page }) => {
  await creerQuiz(page, "À garder", "Sport", [
    { q: "Q ?", reponse: "A", autres: "B, C" },
  ]);
  await creerQuiz(page, "À supprimer", "Sport", [
    { q: "Q ?", reponse: "A", autres: "B, C" },
  ]);
  await page.locator('#community-grid [data-action="delete"]').first().click();
  await repondre(page, false);
  expect(await quizEnregistres(page)).toHaveLength(2);

  await page.locator('#community-grid [data-action="delete"]').first().click();
  expect(await repondre(page, true)).toContain(
    "Supprimer le quiz « À supprimer »",
  );
  // La suppression suit la fermeture de la fenêtre : on attend qu'elle soit faite.
  await expect
    .poll(async () => (await quizEnregistres(page)).map((q) => q.title))
    .toEqual(["À garder"]);

  await page.locator('#community-grid [data-action="delete"]').click();
  await repondre(page, true);
  await expect(page.locator(".empty-state")).toContainText(
    "Aucun quiz pour l’instant.",
  );
});

test("un quiz est limité à 20 questions", async ({ page }) => {
  await page.locator("#create-open").click();
  for (let i = 1; i < 20; i++) await page.locator("#add-question").click();
  await expect(blocs(page)).toHaveCount(20);
  await expect(page.locator("#add-question")).toBeHidden();
});

test("le texte saisi est affiché tel quel, sans être interprété comme du HTML", async ({
  page,
}) => {
  await creerQuiz(page, "<img src=x onerror=alert(1)>", "Sport", [
    { q: "<b>gras</b> ?", reponse: "<i>a</i>", autres: "b, c" },
  ]);
  await expect(
    page.locator("#community-grid img, #community-grid b"),
  ).toHaveCount(0);
  await expect(page.locator("#community-grid h3")).toHaveText(
    "<img src=x onerror=alert(1)>",
  );
  await page.locator("#community-grid .card-play").click();
  await expect(page.locator("#play-view h1")).toHaveText("<b>gras</b> ?");
  await page.locator("#quit").click();
  await page.locator('#community-grid [data-action="edit"]').click();
  await expect(blocs(page).nth(0).locator(".q-text")).toHaveValue(
    "<b>gras</b> ?",
  );
});

test("recherche et filtre par thème", async ({ page }) => {
  await creerQuiz(page, "Les planètes", "Sciences", [
    { q: "Q ?", reponse: "A", autres: "B, C" },
  ]);
  await creerQuiz(page, "Le foot", "Sport", [
    { q: "Q ?", reponse: "A", autres: "B, C" },
  ]);
  await page.locator("#community-search").fill("planè");
  await expect(page.locator("#community-grid h3")).toHaveText(["Les planètes"]);
  await expect(page.locator("#community-status")).toHaveText(
    "1 quiz affiché sur 2.",
  );
  await page.locator("#community-search").fill("zzz");
  await expect(page.locator(".empty-state")).toContainText("Aucun résultat.");
  await page.locator("#community-search").fill("");
  await page.locator("#community-theme").selectOption("Sport");
  await expect(page.locator("#community-grid h3")).toHaveText(["Le foot"]);
});

test("des données abîmées dans le navigateur ne font pas planter le site", async ({
  page,
}) => {
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  await page.evaluate(() => {
    localStorage.setItem(
      "quizorama-community-v1",
      JSON.stringify([
        { id: "x" },
        null,
        42,
        {
          id: "ok",
          title: "Valide",
          theme: "Sport",
          questions: [{ q: "Q ?", answer: "A", options: ["A", "B"] }],
        },
      ]),
    );
    localStorage.setItem("quizorama-scores-v1", '"pas un objet');
  });
  await page.reload();
  await expect(page.locator("#community-grid h3")).toHaveText(["Valide"]);
  await page.evaluate(() =>
    localStorage.setItem("quizorama-community-v1", "{pas du json"),
  );
  await page.reload();
  await expect(page.locator(".empty-state")).toBeVisible();
  expect(erreurs).toEqual([]);
});

test("deux onglets ouverts restent à jour l'un de l'autre", async ({
  page,
  context,
}) => {
  const autre = await context.newPage();
  await autre.goto("/");
  // Un quiz créé dans le premier onglet apparaît dans le second.
  await creerQuiz(page, "Créé ailleurs", "Sport", [
    { q: "Q1 ?", reponse: "Oui", autres: "Non, Peut-être" },
  ]);
  await expect(autre.locator("#community-grid h3")).toHaveText("Créé ailleurs");
  // Le chrono et le style suivent aussi.
  await page.locator("#timer-toggle").check();
  await expect(autre.locator("#timer-toggle")).toBeChecked();
  await page.getByLabel("Style du site").selectOption("ocean");
  await expect(autre.locator("html")).toHaveAttribute("data-theme", "ocean");
  await expect(autre.getByLabel("Style du site")).toHaveValue("ocean");
  // Une partie en cours dans le second onglet n'est pas interrompue.
  await autre.locator('.theme-card[data-theme="Sport"]').click();
  await autre.locator("#play-view .quiz-card .card-link").first().click();
  await page.locator('#community-grid [data-action="play"]').click();
  await page.locator(".topbar .brand").click();
  await expect(autre.locator(".answer-option").first()).toBeVisible();
});
