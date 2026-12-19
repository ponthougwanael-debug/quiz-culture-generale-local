// Sécurité : en-têtes, résistance aux contenus piégés, serveur de test robuste.
// Ces tests reprennent les attaques de l'audit de sécurité du 16/12/2026.
const { test, expect } = require("@playwright/test");

// Texte piégé : s'il était inséré comme du HTML, il créerait des éléments.
const PIEGE = `"><img src=x id=pirate onerror=alert(1)><b id=gras>x</b>'`;
const elementsInjectes = (page) =>
  page.evaluate(
    () => document.querySelectorAll("#pirate, #gras, img[src='x']").length,
  );

test("les en-têtes de sécurité sont complets", async ({ request }) => {
  const h = (await request.get("/")).headers();
  const csp = h["content-security-policy"];
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  // Le site n'utilise aucune image « data: » : elles ne sont pas autorisées.
  expect(csp).not.toContain("data:");
  expect(h["cross-origin-opener-policy"]).toBe("same-origin");
  expect(h["x-content-type-options"]).toBe("nosniff");
  for (const fonction of [
    "camera",
    "microphone",
    "geolocation",
    "payment",
    "usb",
  ])
    expect(h["permissions-policy"]).toContain(`${fonction}=()`);
});

test("un quiz partagé piégé s'affiche comme du texte, avec un avertissement", async ({
  page,
}) => {
  await page.goto("/");
  const code = await page.evaluate(
    (piege) =>
      encodeQuiz({
        title: piege,
        theme: "Sport",
        questions: [
          {
            q: piege,
            options: [piege, "B", "C"],
            answer: piege,
            fact: "Appelez vite le 01 23 45 67 89 !",
          },
        ],
      }),
    PIEGE,
  );
  await page.goto(`/#quiz=${code}`);
  await expect(page.locator("#play-view h1")).toHaveText(PIEGE);
  // Le contenu d'un lien vient de son expéditeur, pas du site : on le dit.
  await expect(page.locator(".shared-warning")).toContainText(
    "écrit par la personne qui vous a envoyé le lien",
  );
  await page.locator("#shared-play").click();
  await page.locator(".answer-option").first().click();
  await page.locator("#next").click();
  expect(await elementsInjectes(page)).toBe(0);
});

test("un quiz créé avec du HTML dans tous les champs reste du texte", async ({
  page,
}) => {
  const dialogues = [];
  page.on("dialog", (d) => {
    dialogues.push(d.message());
    d.dismiss();
  });
  await page.goto("/");
  await page.locator("#create-open").click();
  await page.locator("#quiz-title").fill(PIEGE);
  await page.locator(".q-text").fill(PIEGE);
  await page.locator(".q-answer").fill(PIEGE);
  await page.locator(".q-options").fill("x1, x2");
  await page.locator(".q-fact").fill(PIEGE);
  await page.locator("#create-submit").click();
  await page.locator("#community-search").fill(PIEGE);
  await page.locator('[data-action="play"]').click();
  await page.locator(".answer-option").first().click();
  await page.locator("#next").click();
  expect(await elementsInjectes(page)).toBe(0);
  expect(dialogues).toEqual([]);
});

test("le serveur de test résiste à une adresse malformée", async ({
  request,
}) => {
  expect((await request.get("/%E0%A4%A")).status()).toBe(400);
  // Il répond toujours ensuite.
  expect((await request.get("/")).status()).toBe(200);
});

test("le serveur de test ne sert que les fichiers du site", async ({
  request,
}) => {
  for (const prive of [
    "/.git/config",
    "/.git/HEAD",
    "/CLAUDE.md",
    "/package.json",
    "/tests/serveur.js",
    "/node_modules/.package-lock.json",
    "/_headers",
    "/.assetsignore",
    "/%2Egit/config",
  ])
    expect((await request.get(prive)).status(), prive).toBe(404);
  for (const public_ of ["/", "/app.js", "/sw.js", "/fonts/dm-sans.woff2"])
    expect((await request.get(public_)).status(), public_).toBe(200);
});
