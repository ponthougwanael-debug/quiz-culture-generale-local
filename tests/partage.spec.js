// Partage d'un quiz par lien : le quiz voyage dans l'adresse (#quiz=…).
const { test, expect } = require("@playwright/test");
const {
  jouer,
  remplirQuestion,
  repondre,
  quizEnregistres,
} = require("./outils");

// Sans feuille de partage du système, le lien est copié : on le capture.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    window.liensCopies = [];
    navigator.clipboard.writeText = async (texte) => {
      window.liensCopies.push(texte);
    };
  });
  await page.goto("/");
});

async function creerQuiz(page, titre) {
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill(titre);
  await page.locator("#quiz-theme").selectOption("Sciences");
  await remplirQuestion(page, 0, {
    q: "Planète rouge ?",
    reponse: "Mars",
    autres: "Vénus, Jupiter, Mercure",
    explication: "À cause de l’oxyde de fer.",
  });
  await page.locator("#add-question").click();
  await remplirQuestion(page, 1, {
    q: "Pattes d’une araignée ?",
    reponse: "8",
    autres: "6, 10, 12",
  });
  await page.locator("#create-submit").click();
  await expect(page.locator("#create-dialog")).toBeHidden();
}

// Crée un quiz, clique sur « Partager » et renvoie le lien copié.
async function lienPartage(page, titre = "Mon quiz") {
  await creerQuiz(page, titre);
  await page.locator('#community-grid [data-action="share"]').click();
  await expect(page.locator("#toast")).toHaveText(
    "Lien copié : collez-le pour partager ce quiz.",
  );
  const [lien] = await page.evaluate(() => window.liensCopies);
  return lien;
}

// Ouvre un lien comme le ferait un ami : navigateur vierge, sans aucun quiz.
async function ouvrirChezUnAmi(browser, lien) {
  const ami = await browser.newPage();
  await ami.goto(lien);
  return ami;
}

test("partager un quiz, puis y jouer et l'ajouter sur un autre appareil", async ({
  page,
  browser,
}) => {
  const lien = await lienPartage(page);
  expect(lien).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/#quiz=1\.[\w-]+$/);
  const quizOriginal = (await quizEnregistres(page))[0];

  const ami = await ouvrirChezUnAmi(browser, lien);
  const vue = ami.locator("#play-view");
  await expect(vue.locator("h1")).toHaveText("Mon quiz");
  await expect(vue).toContainText("Sciences · 2 questions");
  // Le quiz est retiré de l'adresse : recharger ne le rouvre pas.
  expect(new URL(ami.url()).hash).toBe("");

  await ami.locator("#shared-play").click();
  await expect(ami.locator("#play-view h1")).toHaveText("Planète rouge ?");
  await jouer(ami, 1);
  await expect(ami.locator(".result-card")).toContainText(
    "Ajoutez ce quiz à vos quiz pour le garder et enregistrer votre score.",
  );
  // Tant qu'il n'est pas ajouté, ni le quiz ni le score ne sont enregistrés.
  expect(await quizEnregistres(ami)).toEqual([]);
  expect(await ami.evaluate(() => getScores())).toEqual({});

  await ami.locator("#shared-save").click();
  await expect(ami.locator("#toast")).toHaveText("Quiz ajouté à vos quiz.");
  await expect(ami.locator("#shared-save")).toBeDisabled();
  const [recu] = await quizEnregistres(ami);
  // Même contenu (explication par défaut comprise), mais un nouvel identifiant.
  expect({ ...recu, id: undefined }).toEqual({
    ...quizOriginal,
    id: undefined,
  });
  expect(recu.id).not.toBe(quizOriginal.id);

  // Le score de la partie jouée est gardé avec le quiz ajouté.
  await ami.locator("#home").click();
  await expect(ami.locator("#community-grid")).toContainText(
    "Meilleur score : 1 / 2",
  );
});

test("un quiz déjà présent n'est pas ajouté deux fois", async ({
  page,
  browser,
}) => {
  const lien = await lienPartage(page);
  const ami = await ouvrirChezUnAmi(browser, lien);
  await ami.locator("#shared-save").click();
  await expect(ami.locator("#toast")).toHaveText("Quiz ajouté à vos quiz.");

  // Le même lien rouvert plus tard.
  await ami.goto(lien);
  await ami.locator("#shared-save").click();
  await expect(ami.locator("#toast")).toHaveText(
    "Ce quiz est déjà dans vos quiz.",
  );
  expect(await quizEnregistres(ami)).toHaveLength(1);
});

test("un lien collé alors que le site est ouvert affiche le quiz", async ({
  page,
}) => {
  const lien = await lienPartage(page, "Collé");
  await page.evaluate((l) => (location.hash = new URL(l).hash), lien);
  await expect(page.locator("#play-view h1")).toHaveText("Collé");
  await page.locator("#back-home").click();
  await expect(page.locator("#theme-grid")).toBeVisible();
});

test("un lien collé pendant la création d'un quiz ferme d'abord la fenêtre", async ({
  page,
}) => {
  const lien = await lienPartage(page, "Reçu");
  // Fenêtre ouverte sans modification : elle se ferme sans question.
  await page.locator("#create-open").click();
  await page.evaluate((l) => (location.hash = new URL(l).hash), lien);
  await expect(page.locator("#play-view h1")).toHaveText("Reçu");
  await expect(page.locator("#create-dialog")).toBeHidden();
  await page.locator("#back-home").click();
  // Avec des modifications : on demande, et refuser garde le travail en cours.
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill("En cours");
  await page.evaluate((l) => (location.hash = new URL(l).hash), lien);
  await repondre(page, false);
  await expect(page.locator("#toast")).toContainText("Quiz partagé non ouvert");
  await expect(page.locator("#create-dialog")).toBeVisible();
  await expect(page.locator("#quiz-title")).toHaveValue("En cours");
  // Accepter ferme la fenêtre et affiche le quiz reçu.
  await page.evaluate((l) => (location.hash = new URL(l).hash), lien);
  await repondre(page, true);
  await expect(page.locator("#create-dialog")).toBeHidden();
  await expect(page.locator("#play-view h1")).toHaveText("Reçu");
});

test("la feuille de partage du téléphone est utilisée quand elle existe", async ({
  page,
}) => {
  await creerQuiz(page, "Mon quiz");
  await page.evaluate(() => {
    window.partages = [];
    navigator.share = async (donnees) => window.partages.push(donnees);
  });
  await page.locator('#community-grid [data-action="share"]').click();
  await expect.poll(() => page.evaluate(() => window.partages.length)).toBe(1);
  const [partage] = await page.evaluate(() => window.partages);
  expect(partage.title).toBe("Mon quiz");
  expect(partage.text).toBe("Un quiz Quizorama : « Mon quiz »");
  expect(partage.url).toContain("#quiz=1.");
  expect(await page.evaluate(() => window.liensCopies)).toEqual([]);
});

test("un lien abîmé ou un quiz invalide est refusé proprement", async ({
  page,
}) => {
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  // Lien fabriqué avec le même format, mais contenu invalide ou piégé.
  const fabriquer = (quiz) => page.evaluate((q) => encodeQuiz(q), quiz);
  const question = {
    q: "Q ?",
    options: ["A", "B", "C"],
    answer: "A",
    fact: "La bonne réponse est : A",
  };
  const codes = [
    "abc",
    "1.!!!",
    "2.AAAA",
    "1." + "A".repeat(40_000),
    await fabriquer({
      title: "Thème inconnu",
      theme: "Cuisine",
      questions: [question],
    }),
    await fabriquer({ title: "Sans question", theme: "Sport", questions: [] }),
  ];
  for (const code of codes) {
    await page.goto(`/#quiz=${code}`);
    await expect(page.locator("#toast")).toHaveText(
      "Ce lien de quiz est invalide ou incomplet.",
    );
    await expect(page.locator("#theme-grid")).toBeVisible();
  }

  // Un titre contenant du HTML est affiché comme du texte.
  const piege = await fabriquer({
    title: "<img src=x onerror=alert(1)>",
    theme: "Sport",
    questions: [question],
  });
  await page.goto(`/#quiz=${piege}`);
  await expect(page.locator("#play-view h1")).toHaveText(
    "<img src=x onerror=alert(1)>",
  );
  await expect(page.locator("#play-view img")).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test("sans presse-papiers, le lien s'affiche dans une fenêtre du site", async ({
  page,
}) => {
  // Aucune fenêtre native du navigateur ne doit s'ouvrir.
  const natives = [];
  page.on("dialog", (d) => {
    natives.push(d.message());
    d.dismiss();
  });
  await creerQuiz(page, "Sans presse-papiers");
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw new Error("refusé");
    };
  });
  await page.locator('#community-grid [data-action="share"]').click();
  const champ = page.locator("#ask-link");
  await expect(champ).toBeVisible();
  await expect(champ).toBeFocused();
  await expect(page.locator("#ask-cancel")).toBeHidden();
  expect(await champ.inputValue()).toContain("#quiz=1.");
  // Le texte est déjà sélectionné, prêt à copier.
  expect(await champ.evaluate((c) => c.selectionEnd - c.selectionStart)).toBe(
    (await champ.inputValue()).length,
  );
  await page.locator("#ask-confirm").click();
  await expect(page.locator("#ask-dialog")).toBeHidden();
  expect(natives).toEqual([]);
});
