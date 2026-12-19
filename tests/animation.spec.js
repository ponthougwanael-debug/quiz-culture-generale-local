// Animation des boutons : survol, appui, flèche, et « réduire les animations ».
const { test, expect } = require("@playwright/test");

const bouton = (page) => page.locator("#random-start");
// Attend la fin de la transition, puis lit le transform calculé.
const transformFinal = (loc) =>
  loc.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished));
    return getComputedStyle(el).transform;
  });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("le bouton Lancer monte au survol et sa flèche glisse", async ({
  page,
}) => {
  expect(await transformFinal(bouton(page))).toBe("none");
  await bouton(page).hover();
  expect(await transformFinal(bouton(page))).toBe("matrix(1, 0, 0, 1, 0, -2)");
  expect(await transformFinal(bouton(page).locator("span"))).toBe(
    "matrix(1, 0, 0, 1, 3, 0)",
  );
  // Seuls transform, background-color et opacity sont animés.
  const proprietes = await bouton(page).evaluate(
    (el) => getComputedStyle(el).transitionProperty,
  );
  expect(proprietes).toBe("transform, background-color, opacity");
});

test("le bouton se tasse à l'appui et lance quand même la partie", async ({
  page,
}) => {
  await bouton(page).scrollIntoViewIfNeeded();
  const boite = await bouton(page).boundingBox();
  await page.mouse.move(boite.x + boite.width / 2, boite.y + boite.height / 2);
  await page.mouse.down();
  expect(await transformFinal(bouton(page))).toBe(
    "matrix(0.97, 0, 0, 0.97, 0, 0)",
  );
  await page.mouse.up();
  await expect(page.locator(".answer-option").first()).toBeVisible();
});

test("avec « réduire les animations », aucun déplacement", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await bouton(page).hover();
  expect(await transformFinal(bouton(page))).toBe("none");
  expect(await transformFinal(bouton(page).locator("span"))).toBe("none");
  await bouton(page).scrollIntoViewIfNeeded();
  const boite = await bouton(page).boundingBox();
  await page.mouse.move(boite.x + 5, boite.y + 5);
  await page.mouse.down();
  expect(await transformFinal(bouton(page))).toBe("none");
  await page.mouse.up();
});
