// Affichage général, polices et politique de sécurité (CSP).
const { test, expect } = require("@playwright/test");

test("la page se charge sans erreur ni violation de la politique de sécurité", async ({
  page,
}) => {
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") erreurs.push(m.text());
  });
  await page.goto("/");
  await expect(page.locator(".theme-card")).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  expect(erreurs).toEqual([]);
});

test("les polices du site sont chargées depuis le site lui-même", async ({
  page,
}) => {
  const requetesExternes = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1")) requetesExternes.push(r.url());
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  // Les deux polices doivent être réellement téléchargées et utilisables.
  const chargees = await page.evaluate(() =>
    [...document.fonts]
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replace(/"/g, ""))
      .sort(),
  );
  expect(chargees).toEqual(["DM Sans", "Space Grotesk"]);
  // « 100 % local » : aucune requête vers un autre site (Google Fonts, etc.).
  expect(requetesExternes).toEqual([]);
});
