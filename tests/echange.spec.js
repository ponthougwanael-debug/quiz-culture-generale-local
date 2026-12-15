// Export et import des quiz communautaires dans un fichier.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { remplirQuestion, quizEnregistres } = require("./outils");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

async function creerQuiz(page, titre, theme) {
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill(titre);
  await page.locator("#quiz-theme").selectOption(theme);
  await remplirQuestion(page, 0, {
    q: "Planète rouge ?",
    reponse: "Mars",
    autres: "Vénus, Jupiter",
  });
  await page.locator("#create-submit").click();
  await expect(page.locator("#create-dialog")).toBeHidden();
}

// Importe un objet (converti en JSON) ou un texte brut.
async function importer(page, contenu) {
  const chooser = page.waitForEvent("filechooser");
  await page.locator("#import-quizzes").click();
  await (
    await chooser
  ).setFiles({
    name: "quiz.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      typeof contenu === "string" ? contenu : JSON.stringify(contenu),
    ),
  });
}

const question = (q = "Capitale du Japon ?") => ({
  q,
  options: ["Tokyo", "Kyoto", "Osaka"],
  answer: "Tokyo",
  fact: "Tokyo est la capitale depuis 1868.",
});
const exportDe = (quizzes) => ({
  format: "quizorama-quiz",
  version: 1,
  quizzes,
});

test("exporter puis réimporter ses quiz sur un appareil vierge", async ({
  page,
}) => {
  await creerQuiz(page, "Les planètes", "Sciences");
  await creerQuiz(page, "Le foot", "Sport");
  const telechargement = page.waitForEvent("download");
  await page.locator("#export-quizzes").click();
  const fichier = await telechargement;
  expect(fichier.suggestedFilename()).toMatch(
    /^quizorama-mes-quiz-\d{4}-\d{2}-\d{2}\.json$/,
  );
  await expect(page.locator("#toast")).toHaveText("2 quiz exportés.");
  const contenu = JSON.parse(fs.readFileSync(await fichier.path(), "utf8"));
  expect(contenu.format).toBe("quizorama-quiz");
  expect(contenu.quizzes).toEqual(await quizEnregistres(page));

  // Appareil vierge : on efface tout, puis on réimporte le fichier.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator(".empty-state")).toBeVisible();
  await importer(page, contenu);
  await expect(page.locator("#toast")).toHaveText("2 quiz importés.");
  await expect(page.locator("#community-grid h3")).toHaveText([
    "Le foot",
    "Les planètes",
  ]);
  expect(await quizEnregistres(page)).toEqual(contenu.quizzes);
});

test("exporter sans aucun quiz affiche un message", async ({ page }) => {
  await page.locator("#export-quizzes").click();
  await expect(page.locator("#toast")).toHaveText(
    "Aucun quiz à exporter : créez-en un d’abord.",
  );
});

test("réimporter un quiz déjà présent ne crée pas de doublon", async ({
  page,
}) => {
  await creerQuiz(page, "Les planètes", "Sciences");
  const quiz = (await quizEnregistres(page))[0];
  await importer(page, exportDe([quiz, { ...quiz, id: "local-autre" }]));
  await expect(page.locator("#toast")).toHaveText("2 quiz déjà présents.");
  expect(await quizEnregistres(page)).toHaveLength(1);
});

test("un identifiant déjà pris est remplacé, pour ne pas mélanger les scores", async ({
  page,
}) => {
  await creerQuiz(page, "Les planètes", "Sciences");
  const [existant] = await quizEnregistres(page);
  await importer(
    page,
    exportDe([
      { ...existant, title: "Autre quiz", questions: [question()] },
      // Même id qu'un quiz préconçu : son meilleur score ne doit pas s'appliquer.
      {
        id: "general",
        title: "Imposteur",
        theme: "Histoire",
        questions: [question()],
      },
    ]),
  );
  await expect(page.locator("#toast")).toHaveText("2 quiz importés.");
  const ids = (await quizEnregistres(page)).map((q) => q.id);
  expect(new Set(ids).size).toBe(3);
  expect(ids).not.toContain("general");
  expect(ids.every((id) => id.startsWith("local-"))).toBe(true);
});

test("les quiz invalides du fichier sont ignorés, les autres importés", async ({
  page,
}) => {
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  await importer(
    page,
    exportDe([
      null,
      { id: "local-1", title: "Sans questions", theme: "Sport", questions: [] },
      {
        id: "local-2",
        title: "Thème inconnu",
        theme: "Cuisine",
        questions: [question()],
      },
      {
        id: "local-3",
        title: "x".repeat(61),
        theme: "Sport",
        questions: [question()],
      },
      {
        id: "local-4",
        title: "Réponse absente",
        theme: "Sport",
        questions: [{ ...question(), answer: "Paris" }],
      },
      {
        id: "local-5",
        title: "Trop de questions",
        theme: "Sport",
        questions: Array.from({ length: 21 }, (_, i) => question(`Q${i} ?`)),
      },
      {
        id: "local-6",
        title: "  <img src=x onerror=alert(1)>  ",
        theme: "Histoire",
        extra: "champ inconnu",
        questions: [{ ...question(), fact: undefined }],
      },
    ]),
  );
  await expect(page.locator("#toast")).toHaveText(
    "1 quiz importé, 6 quiz ignorés car incomplets ou invalides.",
  );
  const [quiz] = await quizEnregistres(page);
  // Champs inconnus retirés, textes nettoyés, explication par défaut ajoutée.
  expect(quiz).toEqual({
    id: "local-6",
    title: "<img src=x onerror=alert(1)>",
    theme: "Histoire",
    questions: [{ ...question(), fact: "La bonne réponse est : Tokyo" }],
  });
  await expect(page.locator("#community-grid img")).toHaveCount(0);
  await expect(page.locator("#community-grid h3")).toHaveText(
    "<img src=x onerror=alert(1)>",
  );
  expect(erreurs).toEqual([]);
});

test("un fichier qui n'est pas un export est refusé sans rien modifier", async ({
  page,
}) => {
  await creerQuiz(page, "Les planètes", "Sciences");
  for (const contenu of ["pas du json", { quizzes: [] }, { autre: 1 }]) {
    await importer(page, contenu);
    await expect(page.locator("#toast")).toHaveText(
      "Ce fichier n’est pas un export de quiz Quizorama.",
    );
  }
  expect(await quizEnregistres(page)).toHaveLength(1);
});

test("l'import vide la recherche pour montrer les quiz importés", async ({
  page,
}) => {
  await creerQuiz(page, "Les planètes", "Sciences");
  await page.locator("#community-search").fill("planè");
  await page.locator("#community-theme").selectOption("Sciences");
  await importer(
    page,
    exportDe([
      {
        id: "local-x",
        title: "Le foot",
        theme: "Sport",
        questions: [question()],
      },
    ]),
  );
  await expect(page.locator("#community-search")).toHaveValue("");
  await expect(page.locator("#community-grid h3")).toHaveText([
    "Le foot",
    "Les planètes",
  ]);
  // Le quiz importé se joue normalement.
  await page.locator("#community-grid .card-play").first().click();
  await expect(page.locator("#play-view h1")).toHaveText("Capitale du Japon ?");
});
