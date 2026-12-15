// Application installable et utilisable sans connexion.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

const racine = path.resolve(__dirname, "..");

test("le manifeste décrit une application installable", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const lien = await page.locator('link[rel="manifest"]').getAttribute("href");
  const reponse = await request.get(`/${lien}`);
  expect(reponse.ok()).toBe(true);
  const manifeste = await reponse.json();
  expect(manifeste.short_name).toBe("Quizorama");
  expect(manifeste.display).toBe("standalone");
  expect(manifeste.start_url).toBe("./");
  const tailles = manifeste.icons.map((i) => i.sizes);
  expect(tailles).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(manifeste.icons.some((i) => i.purpose === "maskable")).toBe(true);
  // Chaque icône existe et a la taille annoncée.
  for (const icone of manifeste.icons) {
    const taille = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return `${img.naturalWidth}x${img.naturalHeight}`;
    }, icone.src);
    expect(taille, icone.src).toBe(icone.sizes);
  }
});

test("les fichiers copiés par le service worker existent tous", () => {
  const texte = fs.readFileSync(path.join(racine, "sw.js"), "utf8");
  const liste = JSON.parse(
    texte.match(/const FILES = (\[[^\]]*\])/)[1].replace(/,(\s*\])/, "$1"),
  );
  expect(liste).toContain("./");
  for (const f of liste.filter((f) => f !== "./"))
    expect(fs.existsSync(path.join(racine, f)), f).toBe(true);
  // Les polices sont toutes copiées, sinon le site hors ligne change d'aspect.
  for (const police of fs.readdirSync(path.join(racine, "fonts")))
    if (police.endsWith(".woff2")) expect(liste).toContain(`fonts/${police}`);
});

test.describe("sans connexion", () => {
  test.use({ serviceWorkers: "allow" });

  test("le site se recharge et un quiz se joue hors ligne", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator(".theme-card")).toHaveCount(6);
    // Les polices locales sont aussi disponibles.
    expect(
      await page.evaluate(async () => {
        await document.fonts.ready;
        return document.fonts.check('700 16px "Space Grotesk"');
      }),
    ).toBe(true);
    await page.locator("#random-start").click();
    await expect(page.locator(".answer-option").first()).toBeVisible();
    // Une adresse avec paramètres renvoie aussi la page d'accueil.
    await page.goto("/?source=ecran-accueil");
    await expect(page.locator(".theme-card")).toHaveCount(6);
  });
});
