// Fonctions partagées par les tests.
const { expect } = require("@playwright/test");

// Index (0 à 3) du bouton de la bonne réponse pour la question affichée.
async function indexBonneReponse(page) {
  const bonne = await page.evaluate(
    () => current.questions[questionIndex].answer,
  );
  const choix = await page
    .locator(".answer-option")
    .evaluateAll((bs) => bs.map((b) => b.dataset.answer));
  return choix.indexOf(bonne);
}

// Joue le quiz en cours : les `nbJustes` premières réponses sont justes,
// les suivantes fausses. Termine sur l'écran de résultat.
async function jouer(page, nbJustes) {
  const total = await page.evaluate(() => current.questions.length);
  for (let i = 0; i < total; i++) {
    const juste = await indexBonneReponse(page);
    const choix = i < nbJustes ? juste : (juste + 1) % 4;
    await page.locator(".answer-option").nth(choix).click();
    await page.locator("#next").click();
  }
  await expect(page.locator(".result-card")).toBeVisible();
}

// Ouvre un thème puis le quiz numéro `n` de ce thème.
async function ouvrirTheme(page, theme, n = 0) {
  await page.locator(`.theme-card[data-theme="${theme}"]`).click();
  await page.locator("#play-view .quiz-card").nth(n).click();
  await expect(page.locator(".answer-option").first()).toBeVisible();
}

// Remplit le bloc de question numéro `i` du formulaire de création.
async function remplirQuestion(page, i, { q, reponse, autres, explication }) {
  const bloc = page.locator("#question-list .question-block").nth(i);
  await bloc.locator(".q-text").fill(q);
  await bloc.locator(".q-answer").fill(reponse);
  await bloc.locator(".q-options").fill(autres);
  if (explication) await bloc.locator(".q-fact").fill(explication);
}

// Répond à la fenêtre de confirmation du site (Confirmer ou Annuler) et
// renvoie la question posée.
async function repondre(page, accepter) {
  const fenetre = page.locator("#ask-dialog");
  await expect(fenetre).toBeVisible();
  const message = await page.locator("#ask-message").textContent();
  await page.locator(accepter ? "#ask-confirm" : "#ask-cancel").click();
  await expect(fenetre).toBeHidden();
  return message;
}

// Quiz de « Mes quiz » enregistrés dans le navigateur.
const quizEnregistres = (page) => page.evaluate(() => getCommunity());

module.exports = {
  indexBonneReponse,
  jouer,
  ouvrirTheme,
  remplirQuestion,
  repondre,
  quizEnregistres,
};
