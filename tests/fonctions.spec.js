// Tests des fonctions « pures » de app.js, appelées directement dans la page :
// plus rapides et plus précis que de passer par l'interface.
const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

// Exécute `fn` dans la page avec `arg` et renvoie son résultat.
const dans = (page, fn, arg) => page.evaluate(fn, arg);

test("esc neutralise les caractères spéciaux du HTML", async ({ page }) => {
  expect(await dans(page, () => esc(`<img src=x onerror="a('b')"> & co`))).toBe(
    "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt; &amp; co",
  );
  expect(await dans(page, () => esc(42))).toBe("42");
});

test("plural accorde le mot au nombre", async ({ page }) => {
  expect(
    await dans(page, () => [0, 1, 2].map((n) => plural(n, "question"))),
  ).toEqual(["0 question", "1 question", "2 questions"]);
});

test("parseDistractors retire les vides, les doublons et la bonne réponse", async ({
  page,
}) => {
  expect(
    await dans(page, () =>
      parseDistractors(" Lyon, , PARIS, lyon,Marseille ,Nice ", "Paris"),
    ),
  ).toEqual(["Lyon", "Marseille", "Nice"]);
  expect(await dans(page, () => parseDistractors("", "Paris"))).toEqual([]);
});

test("isValidQuiz rejette les quiz incomplets", async ({ page }) => {
  const resultats = await dans(page, () => {
    const bon = {
      id: "a",
      title: "Titre",
      theme: "Sport",
      questions: [{ q: "Q ?", options: ["A", "B", "C"], answer: "A" }],
    };
    const avec = (changement) => isValidQuiz({ ...bon, ...changement });
    return {
      bon: !!isValidQuiz(bon),
      sansTitre: !!avec({ title: "  " }),
      sansQuestion: !!avec({ questions: [] }),
      reponseAbsente: !!avec({
        questions: [{ q: "Q ?", options: ["A", "B"], answer: "Z" }],
      }),
      choixVide: !!avec({
        questions: [{ q: "Q ?", options: ["A", ""], answer: "A" }],
      }),
      nul: !!isValidQuiz(null),
    };
  });
  expect(resultats).toEqual({
    bon: true,
    sansTitre: false,
    sansQuestion: false,
    reponseAbsente: false,
    choixVide: false,
    nul: false,
  });
});

test("cleanImportedQuiz nettoie et applique les limites du formulaire", async ({
  page,
}) => {
  const r = await dans(page, () => {
    const quiz = (questions, extra = {}) => ({
      id: " x ",
      title: " Mon quiz ",
      theme: "Sport",
      questions,
      ...extra,
    });
    const question = (options, extra = {}) => ({
      q: " Combien ? ",
      options,
      answer: "1",
      ...extra,
    });
    return {
      propre: cleanImportedQuiz(quiz([question(["1", " 2 ", "3"])])),
      themeInconnu: cleanImportedQuiz(
        quiz([question(["1", "2", "3"])], { theme: "Cuisine" }),
      ),
      troisChoixMinimum: cleanImportedQuiz(quiz([question(["1", "2"])])),
      quatreChoixMaximum: cleanImportedQuiz(
        quiz([question(["1", "2", "3", "4", "5"])]),
      ),
      choixEnDouble: cleanImportedQuiz(quiz([question(["1", "a", "A"])])),
      titreTropLong: cleanImportedQuiz(
        quiz([question(["1", "2", "3"])], { title: "x".repeat(61) }),
      ),
      tropDeQuestions: cleanImportedQuiz(
        quiz(Array.from({ length: 21 }, () => question(["1", "2", "3"]))),
      ),
    };
  });
  expect(r.propre).toEqual({
    id: "x",
    title: "Mon quiz",
    theme: "Sport",
    questions: [
      {
        q: "Combien ?",
        options: ["1", "2", "3"],
        answer: "1",
        fact: "La bonne réponse est : 1",
      },
    ],
  });
  for (const cas of [
    "themeInconnu",
    "troisChoixMinimum",
    "quatreChoixMaximum",
    "choixEnDouble",
    "titreTropLong",
    "tropDeQuestions",
  ])
    expect(r[cas], cas).toBeNull();
});

test("base64url fait l'aller-retour sur tous les octets", async ({ page }) => {
  const r = await dans(page, () => {
    const octets = Uint8Array.from({ length: 256 }, (_, i) => i);
    const texte = toBase64Url(octets);
    return {
      sur: /^[A-Za-z0-9_-]+$/.test(texte),
      retour: [...fromBase64Url(texte)].every((b, i) => b === i),
    };
  });
  expect(r).toEqual({ sur: true, retour: true });
});

test("encodeQuiz puis decodeQuiz redonnent le même quiz", async ({ page }) => {
  const r = await dans(page, async () => {
    const quiz = cleanImportedQuiz({
      id: "z",
      title: "Aller-retour éè 🎲",
      theme: "Histoire",
      questions: [
        { q: "Q1 ?", options: ["A", "B", "C"], answer: "B" },
        {
          q: "Q2 ?",
          options: ["D", "E", "F", "G"],
          answer: "G",
          fact: "Une explication.",
        },
      ],
    });
    const code = await encodeQuiz(quiz);
    const retour = await decodeQuiz(code);
    return {
      code,
      identique:
        JSON.stringify({ ...retour, id: "z" }) === JSON.stringify(quiz),
      abime: await decodeQuiz(code.slice(0, -5)),
      autreVersion: await decodeQuiz("9." + code.split(".")[1]),
    };
  });
  expect(r.code.startsWith("1.")).toBe(true);
  expect(r.identique).toBe(true);
  expect(r.abime).toBeNull();
  expect(r.autreVersion).toBeNull();
});

test("shuffle garde les mêmes éléments sans modifier l'original", async ({
  page,
}) => {
  const r = await dans(page, () => {
    const liste = [1, 2, 3, 4, 5, 6, 7, 8];
    const ordres = new Set();
    let memesElements = true;
    for (let i = 0; i < 50; i++) {
      const m = shuffle(liste);
      memesElements &&= [...m].sort().join() === liste.join();
      ordres.add(m.join());
    }
    return { memesElements, intact: liste.join(), ordres: ordres.size };
  });
  expect(r.memesElements).toBe(true);
  expect(r.intact).toBe("1,2,3,4,5,6,7,8");
  expect(r.ordres).toBeGreaterThan(40);
});

test("resultMessage dépend du pourcentage", async ({ page }) => {
  expect(await dans(page, () => [100, 70, 40, 0].map(resultMessage))).toEqual([
    "Incroyable, sans faute !",
    "Bravo, vous en savez un rayon !",
    "Bien joué, votre curiosité grandit !",
    "Chaque quiz est une nouvelle découverte !",
  ]);
});

test("randomQuiz tire des questions sans doublon, au bon niveau", async ({
  page,
}) => {
  const r = await dans(page, () => {
    const tous = randomQuiz();
    const moyen = randomQuiz("Moyen");
    const moyennes = new Set(
      QUIZZES.filter((q) => q.level === "Moyen").flatMap((q) =>
        q.questions.map((x) => x.q),
      ),
    );
    return {
      ids: [tous.id, moyen.id],
      nombre: tous.questions.length,
      uniques: new Set(tous.questions.map((q) => q.q)).size,
      niveau: moyen.questions.every((q) => moyennes.has(q.q)),
      // Les questions d'origine ne sont pas modifiées par le tirage.
      origineIntacte: QUIZZES.every((quiz) =>
        quiz.questions.every((q) => !("theme" in q)),
      ),
    };
  });
  expect(r).toEqual({
    ids: ["hasard", "hasard-moyen"],
    nombre: 10,
    uniques: 10,
    niveau: true,
    origineIntacte: true,
  });
});

test("getBestScore ignore les scores abîmés ou impossibles", async ({
  page,
}) => {
  const resultats = await dans(page, () => {
    localStorage.setItem(
      SCORES_STORAGE,
      JSON.stringify({
        juste: { score: 7, total: 10 },
        zero: { score: 0, total: 10 },
        totalNul: { score: 3, total: 0 },
        negatif: { score: -1, total: 10 },
        tropGrand: { score: 12, total: 10 },
        texte: { score: "7", total: 10 },
      }),
    );
    return ["juste", "zero", "totalNul", "negatif", "tropGrand", "texte"].map(
      (id) => bestScoreText(id),
    );
  });
  expect(resultats).toEqual([
    "Meilleur score : 7 / 10",
    "Meilleur score : 0 / 10",
    "",
    "",
    "",
    "",
  ]);
  // Un score abîmé est remplacé par le prochain score obtenu.
  const remplace = await dans(page, () => {
    saveBestScore("totalNul", 2, 10);
    return bestScoreText("totalNul");
  });
  expect(remplace).toBe("Meilleur score : 2 / 10");
});

test("getCommunity ne garde que les champs connus, au bon format", async ({
  page,
}) => {
  const quiz = await dans(page, () => {
    localStorage.setItem(
      STORAGE,
      JSON.stringify([
        {
          id: "local-1",
          title: "Trafiqué",
          theme: "Sport",
          inconnu: "<script>",
          questions: [
            {
              q: "Q ?",
              options: ["A", "B", "C"],
              answer: "A",
              fact: { pas: "un texte" },
              piege: true,
            },
            { q: "R ?", options: ["A", "B", "C"], answer: "B", fact: "Vrai." },
          ],
        },
      ]),
    );
    return getCommunity()[0];
  });
  expect(quiz).toEqual({
    id: "local-1",
    title: "Trafiqué",
    theme: "Sport",
    questions: [
      {
        q: "Q ?",
        options: ["A", "B", "C"],
        answer: "A",
        fact: "La bonne réponse est : A",
      },
      { q: "R ?", options: ["A", "B", "C"], answer: "B", fact: "Vrai." },
    ],
  });
});
