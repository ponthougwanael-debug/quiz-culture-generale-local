// Logique de Quizorama. Les thèmes et les quiz préconçus sont dans data.js,
// qui doit être chargé avant ce fichier.

// ---------------------------------------------------------------------------
// Outils généraux
// ---------------------------------------------------------------------------
const STORAGE = "quizorama-community-v1";
const SCORES_STORAGE = "quizorama-scores-v1";
const SETTINGS_STORAGE = "quizorama-reglages-v1";
const MISTAKES_STORAGE = "quizorama-erreurs-v1";

const $ = (selector) => document.querySelector(selector);

// Échappe le texte avant de l'insérer dans du HTML.
function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
const isText = (v) => typeof v === "string" && v.trim() !== "";
const lower = (text) => text.toLocaleLowerCase("fr");
// « 1 question », « 2 questions ».
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

// Défilement doux, sauf si l'appareil demande de réduire les animations.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const scrollBehavior = () => (reducedMotion.matches ? "auto" : "smooth");
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
}

// Après un changement d'écran dans la vue de jeu, le titre reçoit le focus :
// les lecteurs d'écran annoncent ainsi le nouvel écran, et la touche Tab
// repart de là.
function focusHeading() {
  const heading = playView.querySelector("h1");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

// Durée d'affichage d'un message : 4 secondes au moins, davantage pour les
// longs messages (environ le temps de les lire), 10 secondes au plus.
const toastDuration = (text) =>
  Math.min(10_000, Math.max(4_000, text.length * 70));
let toastTimer;
function showToast(text) {
  const toast = $("#toast");
  toast.textContent = text;
  toast.classList.add("show");
  // Un nouveau message repart pour une durée complète.
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => toast.classList.remove("show"),
    toastDuration(text),
  );
}

// Pose une question dans une fenêtre au style du site (au lieu de confirm()).
// Renvoie une promesse : true si la personne confirme, false sinon (bouton
// d'annulation, touche Échap ou clic sur le fond). Avec `link`, affiche un
// lien à copier et un seul bouton (au lieu de prompt()).
const askDialog = $("#ask-dialog");
function ask(
  message,
  { confirm = "Confirmer", cancel = "Annuler", danger = false, link = "" } = {},
) {
  const confirmButton = $("#ask-confirm"),
    cancelButton = $("#ask-cancel"),
    linkField = $("#ask-link");
  $("#ask-message").textContent = message;
  confirmButton.textContent = confirm;
  confirmButton.classList.toggle("button-danger", danger);
  cancelButton.textContent = cancel;
  cancelButton.hidden = !cancel;
  linkField.hidden = !link;
  linkField.value = link;
  askDialog.returnValue = "";
  askDialog.showModal();
  // Par prudence, le focus va sur le choix sans conséquence.
  if (link) linkField.select();
  else cancelButton.focus();
  return new Promise((resolve) =>
    askDialog.addEventListener(
      "close",
      () => resolve(askDialog.returnValue === "oui"),
      { once: true },
    ),
  );
}
askDialog.addEventListener("click", (e) => {
  if (e.target === askDialog) askDialog.close(); // clic sur le fond
});

// ---------------------------------------------------------------------------
// Stockage dans le navigateur
// ---------------------------------------------------------------------------
function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
// Renvoie false si le stockage est indisponible (navigation privée, quota).
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Les données du navigateur peuvent être abîmées ou modifiées à la main :
// on ignore tout quiz qui n'a pas la forme attendue au lieu de planter.
function isValidQuiz(quiz) {
  return (
    quiz &&
    isText(quiz.id) &&
    isText(quiz.title) &&
    isText(quiz.theme) &&
    Array.isArray(quiz.questions) &&
    quiz.questions.length > 0 &&
    quiz.questions.every(
      (q) =>
        q &&
        isText(q.q) &&
        isText(q.answer) &&
        Array.isArray(q.options) &&
        q.options.every(isText) &&
        q.options.includes(q.answer),
    )
  );
}
// Ne garde que les champs connus, au bon format : une explication abîmée
// est remplacée par l'explication par défaut, les champs inconnus retirés.
const normalizeQuiz = ({ id, title, theme, questions }) => ({
  id,
  title,
  theme,
  questions: questions.map(({ q, options, answer, fact }) => ({
    q,
    options,
    answer,
    fact: isText(fact) ? fact : defaultFact(answer),
  })),
});
function getCommunity() {
  const list = readStorage(STORAGE, []);
  return Array.isArray(list) ? list.filter(isValidQuiz).map(normalizeQuiz) : [];
}
const saveCommunity = (list) => writeStorage(STORAGE, list);

// ---------------------------------------------------------------------------
// Meilleurs scores
// ---------------------------------------------------------------------------
function getScores() {
  const scores = readStorage(SCORES_STORAGE, {});
  return scores && typeof scores === "object" && !Array.isArray(scores)
    ? scores
    : {};
}
function getBestScore(quizId) {
  const best = getScores()[quizId];
  // Le stockage peut être modifié à la main : on refuse un score impossible
  // (total nul, score négatif ou supérieur au total).
  return best &&
    Number.isInteger(best.score) &&
    Number.isInteger(best.total) &&
    best.total > 0 &&
    best.score >= 0 &&
    best.score <= best.total
    ? best
    : null;
}
// Enregistre le score s'il bat le précédent record (en pourcentage).
// Renvoie l'ancien record (ou null) pour pouvoir féliciter le joueur.
function saveBestScore(quizId, newScore, total) {
  const previous = getBestScore(quizId);
  if (!previous || newScore / total > previous.score / previous.total) {
    writeStorage(SCORES_STORAGE, {
      ...getScores(),
      [quizId]: { score: newScore, total },
    });
  }
  return previous;
}
function deleteBestScore(quizId) {
  const scores = getScores();
  if (!(quizId in scores)) return;
  delete scores[quizId];
  writeStorage(SCORES_STORAGE, scores);
}
function bestScoreText(quizId) {
  const best = getBestScore(quizId);
  return best ? `Meilleur score : ${best.score} / ${best.total}` : "";
}

// ---------------------------------------------------------------------------
// Erreurs à revoir : chaque question ratée est gardée (avec son thème) jusqu'à
// ce qu'on y réponde juste, dans n'importe quel quiz.
// ---------------------------------------------------------------------------
const MAX_MISTAKES = 100; // au-delà, les plus anciennes sont oubliées
const REVIEW_COUNT = 10;
const REVIEW_ID = "erreurs";
const sameQuestion = (a, b) => a.q === b.q && a.answer === b.answer;

// Ne garde que les champs utiles, au bon format : les données du navigateur
// peuvent être abîmées ou modifiées à la main.
function cleanMistake(question, theme = "") {
  const { q, options, answer, fact, wiki } = question || {};
  const entry = { q, options, answer, theme: question?.theme || theme };
  if (!isValidQuiz({ id: "x", title: "x", theme: "x", questions: [entry] }))
    return null;
  if (!isText(entry.theme)) entry.theme = "Mes erreurs";
  if (isText(fact)) entry.fact = fact;
  if (isText(wiki)) entry.wiki = wiki;
  return entry;
}
function getMistakes() {
  const list = readStorage(MISTAKES_STORAGE, []);
  return Array.isArray(list)
    ? list.map((m) => cleanMistake(m)).filter(Boolean)
    : [];
}
function rememberMistake(question, theme) {
  const entry = cleanMistake(question, theme);
  if (!entry) return;
  const list = getMistakes().filter((m) => !sameQuestion(m, entry));
  writeStorage(MISTAKES_STORAGE, [...list, entry].slice(-MAX_MISTAKES));
}
function forgetMistake(question) {
  const list = getMistakes();
  const kept = list.filter((m) => !sameQuestion(m, question));
  if (kept.length !== list.length) writeStorage(MISTAKES_STORAGE, kept);
}

// Partie de révision : jusqu'à dix erreurs, dans un ordre différent à chaque fois.
function reviewQuiz() {
  return {
    id: REVIEW_ID,
    title: "Revoir mes erreurs",
    theme: "Mes erreurs",
    review: true,
    questions: shuffle(getMistakes()).slice(0, REVIEW_COUNT),
  };
}

// ---------------------------------------------------------------------------
// Accueil : thèmes et « Mes quiz » (quiz créés ou reçus sur cet appareil)
// ---------------------------------------------------------------------------
const themeGrid = $("#theme-grid"),
  randomLevel = $("#random-level"),
  randomBest = $("#random-best"),
  timerToggle = $("#timer-toggle"),
  reviewPanel = $("#review-panel"),
  communityGrid = $("#community-grid"),
  communitySearch = $("#community-search"),
  communityTheme = $("#community-theme"),
  communityStatus = $("#community-status"),
  main = $("#app");

// Les listes de thèmes et de niveaux viennent de data.js.
function fillThemeSelects() {
  for (const select of [communityTheme, $("#quiz-theme")])
    select.append(...THEME_INFO.map((t) => new Option(t.name)));
  randomLevel.append(...LEVELS.map((l) => new Option(l)));
}

// Sous le nom du thème : le meilleur score s'il n'y a qu'un quiz,
// sinon le nombre de quiz et combien ont déjà été joués.
function themeBestScore(theme) {
  const quizzes = QUIZZES.filter((q) => q.theme === theme);
  let text = "";
  if (quizzes.length === 1) text = bestScoreText(quizzes[0].id);
  else if (quizzes.length > 1) {
    const played = quizzes.filter((q) => getBestScore(q.id)).length;
    text = `${quizzes.length} quiz${played ? ` · ${played} joué${played > 1 ? "s" : ""}` : ""}`;
  }
  return text ? `<small class="best-score">${esc(text)}</small>` : "";
}
const themeCard = (t) =>
  `<button type="button" class="theme-card" data-theme="${esc(t.name)}">` +
  `<span class="theme-icon" aria-hidden="true">${esc(t.icon)}</span><strong>${esc(t.name)}</strong>` +
  `<small>${esc(t.count)}</small>${themeBestScore(t.name)}` +
  `<span class="theme-arrow" aria-hidden="true">↗</span></button>`;

function renderReview() {
  const n = getMistakes().length;
  reviewPanel.hidden = n === 0;
  $("#review-count").textContent = `${plural(n, "question")} à revoir`;
}

function renderThemes() {
  randomBest.textContent = bestScoreText(randomQuizId(randomLevel.value));
  renderReview();
  themeGrid.innerHTML = THEME_INFO.map(themeCard).join("");
  themeGrid.querySelectorAll(".theme-card").forEach((el, i) => {
    // Couleur posée en JavaScript : autorisée par la politique de sécurité,
    // contrairement à un attribut style dans le HTML.
    el.style.background = THEME_INFO[i].color;
    el.onclick = () => showTheme(el.dataset.theme);
  });
}

// En-tête commun aux cartes de quiz : thème, nombre de questions et titre.
// `title` remplace le titre simple, par exemple par un bouton.
const quizMeta = (q, title = esc(q.title)) =>
  `<div class="quiz-meta"><span class="tag">${esc(q.theme)}</span>` +
  `<span class="quiz-count">${plural(q.questions.length, "question")}${q.level ? ` · ${esc(q.level)}` : ""}</span></div>` +
  `<h3>${title}</h3>`;

const communityCard = (q) =>
  `<article class="quiz-card community-card" data-id="${esc(q.id)}">${quizMeta(q)}` +
  `<p>${esc(bestScoreText(q.id) || "Créé sur cet appareil")}</p>` +
  `<div class="card-actions">` +
  `<button class="button button-dark card-play" type="button" data-action="play">Jouer <span>↗</span></button>` +
  `<button class="text-button" type="button" data-action="share" aria-label="Partager le quiz ${esc(q.title)}">Partager</button>` +
  `<button class="text-button" type="button" data-action="edit" aria-label="Modifier le quiz ${esc(q.title)}">Modifier</button>` +
  `<button class="text-button danger" type="button" data-action="delete" aria-label="Supprimer le quiz ${esc(q.title)}">Supprimer</button>` +
  `</div></article>`;

const emptyState = (title, text) =>
  `<div class="empty-state"><strong>${esc(title)}</strong>${esc(text)}</div>`;

function renderCommunity() {
  const all = getCommunity(),
    term = lower(communitySearch.value.trim()),
    theme = communityTheme.value;
  const shown = all.filter(
    (q) =>
      (!theme || q.theme === theme) &&
      (!term || lower(q.title).includes(term) || lower(q.theme).includes(term)),
  );
  if (shown.length) {
    communityStatus.textContent = `${shown.length} quiz affiché${shown.length > 1 ? "s" : ""}${shown.length !== all.length ? ` sur ${all.length}` : ""}.`;
    communityGrid.innerHTML = shown.map(communityCard).join("");
  } else if (all.length) {
    communityStatus.textContent = "Aucun quiz ne correspond à votre recherche.";
    communityGrid.innerHTML = emptyState(
      "Aucun résultat.",
      "Essayez un autre mot ou changez le thème.",
    );
  } else {
    communityStatus.textContent = "";
    communityGrid.innerHTML = emptyState(
      "Aucun quiz pour l’instant.",
      "Créez votre premier quiz, ou ouvrez un lien de quiz qu’on vous a partagé.",
    );
  }
}

// Un seul écouteur pour tous les boutons des cartes de « Mes quiz ».
communityGrid.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;
  const id = button.closest(".quiz-card").dataset.id;
  const quiz = getCommunity().find((q) => q.id === id);
  if (!quiz) return;
  const actions = {
    play: startQuiz,
    share: shareQuiz,
    edit: openEditor,
    delete: deleteQuiz,
  };
  actions[button.dataset.action]?.(quiz);
});
communitySearch.addEventListener("input", renderCommunity);
communityTheme.addEventListener("change", renderCommunity);

// ---------------------------------------------------------------------------
// Questions au hasard et mode chrono
// ---------------------------------------------------------------------------
const RANDOM_COUNT = 10;
// Un meilleur score par niveau choisi : « hasard », « hasard-facile »…
const randomQuizId = (level) => (level ? `hasard-${lower(level)}` : "hasard");

// Tire des questions des quiz préconçus, toutes différentes, en gardant
// le thème de chacune pour l'afficher pendant la partie.
function randomQuiz(level = "") {
  const pool = QUIZZES.filter((q) => !level || q.level === level).flatMap(
    (quiz) => quiz.questions.map((q) => ({ ...q, theme: quiz.theme })),
  );
  return {
    id: randomQuizId(level),
    title: level ? `Questions au hasard · ${level}` : "Questions au hasard",
    theme: "Tous les thèmes",
    random: true,
    level,
    questions: shuffle(pool).slice(0, RANDOM_COUNT),
  };
}
$("#random-start").onclick = () => startQuiz(randomQuiz(randomLevel.value));
$("#review-start").onclick = () => startQuiz(reviewQuiz());
$("#review-clear").onclick = async () => {
  if (
    !(await ask("Effacer toutes les questions à revoir ?", {
      confirm: "Tout effacer",
      danger: true,
    }))
  )
    return;
  writeStorage(MISTAKES_STORAGE, []);
  renderReview();
  showToast("Les questions à revoir ont été effacées.");
};
randomLevel.addEventListener("change", renderThemes);

const TIME_PER_QUESTION = 20; // secondes
const getSettings = () => {
  const settings = readStorage(SETTINGS_STORAGE, {});
  return settings && typeof settings === "object" ? settings : {};
};
timerToggle.checked = getSettings().timer === true;
timerToggle.addEventListener("change", () =>
  writeStorage(SETTINGS_STORAGE, {
    ...getSettings(),
    timer: timerToggle.checked,
  }),
);

// Le chrono se base sur l'heure de fin, pour ne pas dériver.
let timerId = null;
function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}
function startTimer() {
  stopTimer();
  if (!timerToggle.checked) return;
  const display = $("#timer"),
    end = Date.now() + TIME_PER_QUESTION * 1000;
  const tick = () => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    display.textContent = `⏱ ${left} s`;
    display.classList.toggle("urgent", left <= 5);
    if (left === 0) timeUp();
  };
  display.hidden = false;
  tick();
  timerId = setInterval(tick, 250);
}

// ---------------------------------------------------------------------------
// Partie en cours
// ---------------------------------------------------------------------------
const playView = $("#play-view");
let current = null,
  currentOptions = [],
  questionIndex = 0,
  score = 0,
  locked = false;

// Choix d'un quiz quand le thème en propose plusieurs.
function showTheme(theme) {
  const available = QUIZZES.filter((q) => q.theme === theme);
  if (available.length === 1) return startQuiz(available[0]);
  showPlayView();
  playView.innerHTML =
    `<div class="play-top"><button class="text-button" id="back-home">← Retour à l’accueil</button>` +
    `<span class="progress-label">CHOISIR UN QUIZ</span></div>` +
    `<p class="eyebrow">${esc(theme.toUpperCase())}</p><h1>À vous de choisir.</h1>` +
    `<div class="quiz-grid theme-quiz-grid">${available
      .map(
        (q) =>
          // Le titre est un vrai bouton, étiré sur toute la carte (CSS).
          `<article class="quiz-card">${quizMeta(q, `<button type="button" class="card-link" data-id="${esc(q.id)}">${esc(q.title)}</button>`)}` +
          `<p>${esc(bestScoreText(q.id) || "Quiz préparé pour vous")}</p><span class="quiz-play" aria-hidden="true">↗</span></article>`,
      )
      .join("")}</div>`;
  $("#back-home").onclick = leavePlayView;
  playView.querySelectorAll(".card-link").forEach((el) => {
    el.onclick = () => startQuiz(QUIZZES.find((q) => q.id === el.dataset.id));
  });
  scrollToTop();
  focusHeading();
}

function startQuiz(quiz) {
  if (!quiz?.questions?.length) return;
  current = quiz;
  questionIndex = 0;
  score = 0;
  currentOptions = quiz.questions.map((question) => shuffle(question.options));
  stopTimer();
  showPlayView();
  scrollToTop();
  renderQuestion();
}

// Mélange de Fisher-Yates : chaque ordre a la même probabilité.
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function renderQuestion() {
  const q = current.questions[questionIndex],
    total = current.questions.length,
    isLast = questionIndex === total - 1;
  locked = false;
  const answers = currentOptions[questionIndex]
    .map(
      (a, i) =>
        `<button class="answer-option" data-answer="${esc(a)}" aria-keyshortcuts="${i + 1} ${String.fromCharCode(65 + i)}">` +
        `<span class="answer-letter">${String.fromCharCode(65 + i)}</span>${esc(a)}</button>`,
    )
    .join("");
  playView.innerHTML =
    `<div class="play-top"><button class="text-button" id="quit">← Quitter le quiz</button>` +
    `<span class="progress-label"><span class="timer" id="timer" role="timer" hidden></span>${questionIndex + 1} / ${total}</span></div>` +
    `<div class="progress-track" role="progressbar" aria-label="Progression dans le quiz" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${questionIndex}" aria-valuetext="Question ${questionIndex + 1} sur ${total}"><div class="progress-fill"></div></div>` +
    `<p class="eyebrow">${esc((q.theme || current.theme).toUpperCase())}</p><h1>${esc(q.q)}</h1>` +
    `<div class="answer-grid">${answers}</div>` +
    `<p class="feedback" id="feedback" aria-live="polite"></p>` +
    `<p class="keyboard-hint">Au clavier : touches 1 à ${currentOptions[questionIndex].length} ou A à ${String.fromCharCode(64 + currentOptions[questionIndex].length)} pour répondre, Entrée pour continuer.</p>` +
    `<button class="button button-dark next-button hidden" id="next">${isLast ? "Voir mon résultat" : "Question suivante"} <span>→</span></button>`;
  playView.querySelector(".progress-fill").style.width =
    `${(questionIndex / total) * 100}%`;
  $("#quit").onclick = leavePlayView;
  playView
    .querySelectorAll(".answer-option")
    .forEach((b) => (b.onclick = () => chooseAnswer(b)));
  $("#next").onclick = () => {
    if (isLast) return renderResult();
    questionIndex++;
    renderQuestion();
  };
  focusHeading();
  startTimer();
}

// `button` est la réponse choisie, ou null si le temps est écoulé.
function chooseAnswer(button) {
  if (locked) return;
  locked = true;
  stopTimer();
  const q = current.questions[questionIndex],
    correct = button?.dataset.answer === q.answer;
  if (correct) score++;
  if (correct) forgetMistake(q);
  else rememberMistake(q, current.theme);
  playView.querySelectorAll(".answer-option").forEach((b) => {
    b.disabled = true;
    if (b.dataset.answer === q.answer) b.classList.add("correct");
  });
  if (button && !correct) button.classList.add("incorrect");
  const feedback = $("#feedback");
  feedback.className = `feedback ${correct ? "ok" : "no"}`;
  const start = correct
    ? "Bien joué ! "
    : button
      ? "Pas tout à fait. "
      : `Temps écoulé ! La bonne réponse était : ${q.answer}. `;
  feedback.textContent =
    start + (q.fact || (button ? `La bonne réponse était : ${q.answer}` : ""));
  const next = $("#next");
  next.classList.remove("hidden");
  // Sans clic (temps écoulé), on garde le clavier près de la suite.
  if (!button) next.focus();
}
const timeUp = () => chooseAnswer(null);

// Raccourcis clavier pendant une question : 1 à 4 ou A à D pour répondre,
// Entrée pour passer à la suite une fois la réponse donnée.
document.addEventListener("keydown", (e) => {
  if (
    !isPlaying() ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    dialog.open ||
    askDialog.open
  )
    return;
  if (e.target.closest?.("input, select, textarea")) return;
  const answers = [...playView.querySelectorAll(".answer-option")];
  if (!answers.length) return;
  const key = e.key.toUpperCase();
  let index = -1;
  if (/^[1-9]$/.test(key)) index = Number(key) - 1;
  else if (/^[A-Z]$/.test(key)) index = key.charCodeAt(0) - 65;
  if (index >= 0 && index < answers.length && !locked) {
    e.preventDefault();
    chooseAnswer(answers[index]);
    return;
  }
  // Entrée sur un bouton garde son comportement habituel.
  const next = $("#next");
  if (
    e.key === "Enter" &&
    locked &&
    next &&
    !next.classList.contains("hidden") &&
    !e.target.closest?.("button, a")
  ) {
    e.preventDefault();
    next.click();
  }
});

function resultMessage(percent) {
  if (percent === 100) return "Incroyable, sans faute !";
  if (percent >= 70) return "Bravo, vous en savez un rayon !";
  if (percent >= 40) return "Bien joué, votre curiosité grandit !";
  return "Chaque quiz est une nouvelle découverte !";
}

function wikipediaLink(question) {
  const subject = question.wiki || question.answer;
  const url =
    "https://fr.wikipedia.org/w/index.php?search=" +
    encodeURIComponent(subject);
  return `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${esc(subject)} <span aria-hidden="true">↗</span></a></li>`;
}

function renderResult() {
  const total = current.questions.length,
    percent = Math.round((score / total) * 100),
    // Un quiz reçu par lien n'est pas enregistré : son score non plus.
    // Ni score enregistré pour un quiz reçu par lien, ni pour une révision.
    previous =
      current.shared || current.review
        ? null
        : saveBestScore(current.id, score, total),
    best = getBestScore(current.id),
    mistakesLeft = getMistakes().length;
  let recordText = "Premier score enregistré sur cet appareil.";
  if (current.review)
    recordText = mistakesLeft
      ? `Il reste ${plural(mistakesLeft, "question")} à revoir.`
      : "Plus aucune question à revoir : bravo !";
  else if (current.shared)
    recordText =
      "Ajoutez ce quiz à vos quiz pour le garder et enregistrer votre score.";
  else if (previous && score / total > previous.score / previous.total)
    recordText = `Nouveau record ! Votre ancien meilleur score était de ${previous.score} / ${previous.total}.`;
  else if (previous)
    recordText = `Votre meilleur score : ${best.score} / ${best.total}.`;
  const icon = percent === 100 ? "🏆" : percent >= 50 ? "🎉" : "🌱";
  playView.innerHTML =
    `<div class="result-card"><div class="result-icon">${icon}</div>` +
    `<p class="eyebrow">QUIZ TERMINÉ · ${esc(current.title.toUpperCase())}</p>` +
    `<h1>${resultMessage(percent)}</h1><div class="result-score">${score} / ${total}</div>` +
    `<p>${percent}% de bonnes réponses.<br>${esc(recordText)}</p>` +
    `<section class="result-wikipedia"><h2>Envie d’en savoir davantage ?</h2>` +
    `<p>Explorez les réponses sur Wikipédia :</p><ul>${current.questions.map(wikipediaLink).join("")}</ul></section>` +
    `<div class="result-actions">` +
    (current.review && !mistakesLeft
      ? ""
      : `<button class="button button-dark" id="replay">Rejouer <span>↻</span></button>`) +
    (!current.review && score < total
      ? `<button class="button button-outline" id="review">Revoir mes erreurs</button>`
      : "") +
    (current.shared
      ? `<button class="button button-outline" id="shared-save">Ajouter à mes quiz</button>`
      : "") +
    `<button class="button button-outline" id="home">Retour à l’accueil</button></div></div>`;
  // Les questions au hasard et les révisions sont tirées à nouveau à chaque partie.
  $("#replay")?.addEventListener("click", () =>
    startQuiz(
      current.random
        ? randomQuiz(current.level)
        : current.review
          ? reviewQuiz()
          : current,
    ),
  );
  $("#review")?.addEventListener("click", () => startQuiz(reviewQuiz()));
  $("#home").onclick = leavePlayView;
  // Le score de la partie qui vient d'être jouée est gardé avec le quiz.
  const playedScore = score;
  $("#shared-save")?.addEventListener("click", (e) =>
    saveSharedQuiz(current, e.currentTarget, playedScore),
  );
  focusHeading();
}

// ---------------------------------------------------------------------------
// Navigation entre l'accueil et la vue de jeu
// ---------------------------------------------------------------------------
const isPlaying = () => !playView.classList.contains("hidden");

// Entrer dans la vue de jeu ajoute une étape à l'historique du navigateur,
// pour que le bouton « Précédent » ramène à l'accueil au lieu de quitter le site.
function showPlayView() {
  if (!isPlaying()) history.pushState({ view: "play" }, "");
  main.classList.add("hidden");
  playView.classList.remove("hidden");
}
function showHome() {
  stopTimer();
  playView.classList.add("hidden");
  main.classList.remove("hidden");
  renderThemes();
  renderCommunity();
}
// Boutons « Quitter » / « Retour » : on revient dans l'historique si possible,
// pour ne pas laisser une étape « jeu » fantôme derrière soi.
function leavePlayView() {
  if (history.state?.view === "play") history.back();
  else {
    showHome();
    scrollToTop();
  }
}
window.addEventListener("popstate", () => {
  if (!isPlaying()) return;
  showHome();
  scrollToTop();
});
// Liens du menu, du logo et du pied de page pendant une partie : on réaffiche
// l'accueil, et le lien prend la place de l'étape « partie » dans l'historique
// (sinon « Précédent » ramènerait d'abord sur cette étape, sans effet visible).
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link || !isPlaying()) return;
  e.preventDefault();
  const hash = link.getAttribute("href");
  if (history.state?.view === "play") history.replaceState(null, "", hash);
  else history.pushState(null, "", hash);
  showHome();
  document.querySelector(hash)?.scrollIntoView();
});

// ---------------------------------------------------------------------------
// Création, modification et suppression de « Mes quiz »
// ---------------------------------------------------------------------------
const MAX_QUESTIONS = 20;
// Une question compte 3 ou 4 choix : la bonne réponse et 2 ou 3 autres.
const MIN_DISTRACTORS = 2,
  MAX_DISTRACTORS = 3;
const dialog = $("#create-dialog"),
  createForm = $("#create-form"),
  questionList = $("#question-list"),
  addQuestionButton = $("#add-question"),
  formError = $("#form-error");
let editingId = null,
  fieldCounter = 0,
  formSnapshot = "";

// Valeurs de tous les champs du formulaire, pour repérer les modifications.
const formValues = () =>
  JSON.stringify(
    [...createForm.querySelectorAll("input, select, textarea")].map(
      (f) => f.value,
    ),
  );

// Découpe les autres réponses, retire les vides, les doublons et la bonne
// réponse (sans tenir compte des majuscules).
function parseDistractors(raw, answer) {
  return raw
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .filter(
      (x, i, list) =>
        lower(x) !== lower(answer) &&
        list.findIndex((y) => lower(y) === lower(x)) === i,
    );
}
const defaultFact = (answer) => `La bonne réponse est : ${answer}`;

function addQuestionBlock(question = null) {
  const n = ++fieldCounter;
  const block = document.createElement("fieldset");
  block.className = "question-block";
  block.innerHTML =
    `<legend></legend><button class="text-button remove-question" type="button">Retirer</button>` +
    `<label for="q-text-${n}">Votre question</label>` +
    `<input id="q-text-${n}" class="q-text" maxlength="180" placeholder="Ex. Quelle planète est surnommée la planète rouge ?" required>` +
    `<label for="q-answer-${n}">Bonne réponse</label>` +
    `<input id="q-answer-${n}" class="q-answer" maxlength="100" placeholder="Ex. Mars" required>` +
    `<label for="q-options-${n}">Autres réponses (2 ou 3, séparées par des virgules)</label>` +
    `<input id="q-options-${n}" class="q-options" maxlength="200" placeholder="Vénus, Jupiter, Mercure" required>` +
    `<label for="q-fact-${n}">Explication <span class="optional">(facultative)</span></label>` +
    `<input id="q-fact-${n}" class="q-fact" maxlength="220" placeholder="Ex. Sa poussière riche en fer lui donne sa couleur.">`;
  if (question) {
    // Valeurs posées via .value : pas d'injection de HTML possible.
    block.querySelector(".q-text").value = question.q;
    block.querySelector(".q-answer").value = question.answer;
    block.querySelector(".q-options").value = question.options
      .filter((o) => o !== question.answer)
      .join(", ");
    // L'explication par défaut n'est pas reproposée : elle sera recalculée.
    if (question.fact && question.fact !== defaultFact(question.answer))
      block.querySelector(".q-fact").value = question.fact;
  }
  block.querySelector(".remove-question").addEventListener("click", () => {
    block.remove();
    updateQuestionBlocks();
    questionList.querySelector(".q-text")?.focus();
  });
  questionList.append(block);
  updateQuestionBlocks();
  return block;
}
// Renumérote les questions et n'affiche « Retirer » que s'il en reste plusieurs.
function updateQuestionBlocks() {
  const blocks = [...questionList.querySelectorAll(".question-block")];
  blocks.forEach((block, i) => {
    const remove = block.querySelector(".remove-question");
    block.querySelector("legend").textContent = `Question ${i + 1}`;
    remove.hidden = blocks.length === 1;
    remove.setAttribute("aria-label", `Retirer la question ${i + 1}`);
  });
  addQuestionButton.hidden = blocks.length >= MAX_QUESTIONS;
}

function openEditor(quiz = null) {
  editingId = quiz?.id ?? null;
  createForm.reset();
  formError.textContent = "";
  questionList.innerHTML = "";
  $("#create-heading").textContent = quiz
    ? "Modifier le quiz"
    : "Créer un quiz";
  $("#create-submit").firstChild.textContent = quiz
    ? "Enregistrer les modifications "
    : "Enregistrer mon quiz ";
  if (quiz) {
    $("#quiz-title").value = quiz.title;
    $("#quiz-theme").value = quiz.theme;
    quiz.questions.forEach((q) => addQuestionBlock(q));
  } else addQuestionBlock();
  formSnapshot = formValues();
  dialog.showModal();
}

function showFormError(message, field) {
  formError.textContent = message;
  field?.focus();
}

// Lit une question du formulaire. Renvoie la question, ou affiche l'erreur
// sur le bon champ et renvoie null.
function readQuestionBlock(block, i) {
  const field = (cls) => block.querySelector(cls),
    q = field(".q-text").value.trim(),
    answer = field(".q-answer").value.trim(),
    distractors = parseDistractors(field(".q-options").value, answer),
    fact = field(".q-fact").value.trim(),
    error = (text, cls) => {
      showFormError(`Question ${i + 1} : ${text}`, field(cls));
      return null;
    };
  if (!q) return error("écrivez la question.", ".q-text");
  if (!answer) return error("indiquez la bonne réponse.", ".q-answer");
  if (distractors.length < MIN_DISTRACTORS)
    return error(
      "ajoutez au moins deux autres réponses, différentes de la bonne réponse.",
      ".q-options",
    );
  // Au-delà, les réponses en trop étaient auparavant supprimées sans prévenir.
  if (distractors.length > MAX_DISTRACTORS)
    return error(
      `indiquez trois autres réponses au maximum (vous en avez saisi ${distractors.length}).`,
      ".q-options",
    );
  return {
    q,
    options: [answer, ...distractors],
    answer,
    fact: fact || defaultFact(answer),
  };
}

function saveQuizFromForm() {
  formError.textContent = "";
  const title = $("#quiz-title").value.trim(),
    theme = $("#quiz-theme").value,
    questions = [];
  if (!title)
    return showFormError("Donnez un titre à votre quiz.", $("#quiz-title"));
  for (const [i, block] of [
    ...questionList.querySelectorAll(".question-block"),
  ].entries()) {
    const question = readQuestionBlock(block, i);
    if (!question) return;
    questions.push(question);
  }
  const list = getCommunity();
  const existing = list.find((q) => q.id === editingId);
  if (existing) {
    // Si les questions changent, l'ancien meilleur score n'a plus de sens.
    if (JSON.stringify(existing.questions) !== JSON.stringify(questions))
      deleteBestScore(existing.id);
    // Une question retirée ou réécrite n'est plus à revoir.
    for (const old of existing.questions)
      if (!questions.some((q) => sameQuestion(q, old))) forgetMistake(old);
    Object.assign(existing, { title, theme, questions });
  } else list.unshift({ id: newQuizId(), title, theme, questions });
  if (!saveCommunity(list))
    return showFormError("Impossible d’enregistrer dans ce navigateur.");
  dialog.close();
  renderCommunity();
  showToast(
    existing
      ? "Vos modifications ont été enregistrées."
      : "Votre quiz a bien été enregistré sur cet appareil.",
  );
  $("#mes-quiz").scrollIntoView({ behavior: scrollBehavior() });
}

async function deleteQuiz(quiz) {
  if (
    !(await ask(
      `Supprimer le quiz « ${quiz.title} » ? Cette action est définitive.`,
      { confirm: "Supprimer", danger: true },
    ))
  )
    return;
  if (!saveCommunity(getCommunity().filter((q) => q.id !== quiz.id)))
    return showToast("Impossible de modifier les données de ce navigateur.");
  deleteBestScore(quiz.id);
  renderCommunity();
  showToast("Le quiz a été supprimé.");
}

// ---------------------------------------------------------------------------
// Export et import de « Mes quiz » (fichier JSON)
// ---------------------------------------------------------------------------
const EXPORT_FORMAT = "quizorama-quiz";
const MAX_IMPORT_SIZE = 2_000_000; // octets
// Mêmes limites que les champs du formulaire de création.
const LIMITS = { title: 60, q: 180, answer: 100, option: 100, fact: 220 };
const importFile = $("#import-file");

const newQuizId = () =>
  `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
// « 1 quiz importé », « 2 quiz importés » (quiz est invariable).
const quizCount = (n, word) => `${n} quiz ${word}${n > 1 ? "s" : ""}`;

function exportQuizzes() {
  const quizzes = getCommunity();
  if (!quizzes.length)
    return showToast("Aucun quiz à exporter : créez-en un d’abord.");
  const data = {
    format: EXPORT_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    quizzes,
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `quizorama-mes-quiz-${data.exportedAt.slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`${quizCount(quizzes.length, "exporté")}.`);
}

// Un fichier importé vient de l'extérieur : on ne garde que les champs
// connus, nettoyés, et on refuse ce que le formulaire n'aurait pas permis.
function cleanImportedQuiz(raw) {
  if (!isValidQuiz(raw)) return null;
  const quiz = {
    id: raw.id.trim(),
    title: raw.title.trim(),
    theme: raw.theme,
    questions: raw.questions.map((item) => {
      const answer = item.answer.trim();
      return {
        q: item.q.trim(),
        options: item.options.map((o) => o.trim()),
        answer,
        fact: isText(item.fact) ? item.fact.trim() : defaultFact(answer),
      };
    }),
  };
  const fits = (text, max) => text.length <= max;
  const valid =
    THEME_INFO.some((t) => t.name === quiz.theme) &&
    fits(quiz.title, LIMITS.title) &&
    quiz.questions.length <= MAX_QUESTIONS &&
    quiz.questions.every(
      (q) =>
        fits(q.q, LIMITS.q) &&
        fits(q.answer, LIMITS.answer) &&
        fits(q.fact, LIMITS.fact) &&
        q.options.length >= 1 + MIN_DISTRACTORS &&
        q.options.length <= 1 + MAX_DISTRACTORS &&
        q.options.every((o) => fits(o, LIMITS.option)) &&
        new Set(q.options.map(lower)).size === q.options.length,
    );
  return valid ? quiz : null;
}

// Deux quiz identiques (titre, thème et questions), quel que soit leur id.
const sameQuiz = (a, b) =>
  JSON.stringify([a.title, a.theme, a.questions]) ===
  JSON.stringify([b.title, b.theme, b.questions]);

// Ajoute les quiz d'un export en tête de liste. Les quiz déjà présents sont
// ignorés ; un id déjà pris (ou celui d'un quiz préconçu) est remplacé, pour
// ne pas mélanger les meilleurs scores.
function importQuizzes(data) {
  const raw = Array.isArray(data)
    ? data
    : data?.format === EXPORT_FORMAT && data.quizzes;
  if (!Array.isArray(raw))
    return showToast("Ce fichier n’est pas un export de quiz Quizorama.");
  const list = getCommunity(),
    imported = [];
  let duplicates = 0,
    invalid = 0;
  for (const item of raw) {
    const quiz = cleanImportedQuiz(item);
    if (!quiz) {
      invalid++;
      continue;
    }
    const known = [...imported, ...list];
    if (known.some((q) => sameQuiz(q, quiz))) {
      duplicates++;
      continue;
    }
    if (
      !quiz.id.startsWith("local-") ||
      known.some((q) => q.id === quiz.id) ||
      QUIZZES.some((q) => q.id === quiz.id)
    )
      quiz.id = newQuizId();
    imported.push(quiz);
  }
  if (imported.length && !saveCommunity([...imported, ...list]))
    return showToast("Impossible d’enregistrer dans ce navigateur.");
  // On vide la recherche pour que les quiz importés soient bien visibles.
  communitySearch.value = "";
  communityTheme.value = "";
  renderCommunity();
  const parts = [];
  if (imported.length) parts.push(quizCount(imported.length, "importé"));
  if (duplicates) parts.push(quizCount(duplicates, "déjà présent"));
  if (invalid)
    parts.push(
      `${quizCount(invalid, "ignoré")} car incomplet${invalid > 1 ? "s" : ""} ou invalide${invalid > 1 ? "s" : ""}`,
    );
  showToast(
    parts.length
      ? `${parts.join(", ")}.`
      : "Aucun quiz trouvé dans ce fichier.",
  );
}

async function importFromFile(file) {
  if (file.size > MAX_IMPORT_SIZE)
    return showToast("Ce fichier est trop volumineux pour être un export.");
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return showToast("Ce fichier n’est pas un export de quiz Quizorama.");
  }
  importQuizzes(data);
}

$("#export-quizzes").onclick = exportQuizzes;
$("#import-quizzes").onclick = () => importFile.click();
importFile.addEventListener("change", async () => {
  const [file] = importFile.files;
  if (file) await importFromFile(file);
  // Permet de réimporter le même fichier.
  importFile.value = "";
});

// ---------------------------------------------------------------------------
// Partage d'un quiz par lien
// ---------------------------------------------------------------------------
// Le quiz voyage dans le lien lui-même, après le « # » : cette partie de
// l'adresse n'est jamais envoyée au serveur. Format : #quiz=1.<données>, où
// les données sont le quiz en JSON, compressé puis encodé en base64url.
const SHARE_PREFIX = "#quiz=";
const SHARE_VERSION = "1";
const MAX_SHARE_LENGTH = 30_000; // caractères dans le lien
const MAX_SHARE_JSON = 200_000; // octets une fois décompressé

function toBase64Url(bytes) {
  let text = "";
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(text) {
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function encodeQuiz(quiz) {
  const data = {
    title: quiz.title,
    theme: quiz.theme,
    // L'explication par défaut est recalculée à l'arrivée : inutile de l'envoyer.
    questions: quiz.questions.map(({ q, options, answer, fact }) =>
      fact === defaultFact(answer)
        ? { q, options, answer }
        : { q, options, answer, fact },
    ),
  };
  const stream = new Blob([JSON.stringify(data)])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return `${SHARE_VERSION}.${toBase64Url(bytes)}`;
}

// Renvoie le quiz contenu dans un lien, vérifié comme un fichier importé,
// ou null si le lien est abîmé, trop gros ou invalide.
async function decodeQuiz(code) {
  const [version, payload] = code.split(".");
  if (version !== SHARE_VERSION || !payload || code.length > MAX_SHARE_LENGTH)
    return null;
  try {
    const reader = new Blob([fromBase64Url(payload)])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"))
      .getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      // Protection contre un lien qui se décompresserait en données énormes.
      if (size > MAX_SHARE_JSON) {
        reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const data = JSON.parse(await new Blob(chunks).text());
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    return cleanImportedQuiz({ ...data, id: "partage" });
  } catch {
    return null;
  }
}

async function shareQuiz(quiz) {
  const url =
    location.href.split("#")[0] + SHARE_PREFIX + (await encodeQuiz(quiz));
  if (url.length > MAX_SHARE_LENGTH)
    return showToast(
      "Ce quiz est trop long pour un lien : partagez-le plutôt par export.",
    );
  // Sur téléphone : la feuille de partage du système (messageries, etc.).
  if (navigator.share) {
    try {
      await navigator.share({
        title: quiz.title,
        text: `Un quiz Quizorama : « ${quiz.title} »`,
        url,
      });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // partage annulé
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    showToast("Lien copié : collez-le pour partager ce quiz.");
  } catch {
    await ask("Copiez ce lien pour partager le quiz :", {
      confirm: "Fermer",
      cancel: "",
      link: url,
    });
  }
}

// Ajoute un quiz reçu par lien aux quiz de l'appareil (sauf s'il y est déjà),
// avec le score de la partie qui vient d'être jouée, le cas échéant.
function saveSharedQuiz(quiz, button, playedScore = null) {
  const list = getCommunity();
  const { title, theme, questions } = quiz;
  if (list.some((q) => sameQuiz(q, quiz))) {
    showToast("Ce quiz est déjà dans vos quiz.");
  } else {
    const id = newQuizId();
    if (!saveCommunity([{ id, title, theme, questions }, ...list]))
      return showToast("Impossible d’enregistrer dans ce navigateur.");
    if (playedScore !== null) saveBestScore(id, playedScore, questions.length);
    showToast("Quiz ajouté à vos quiz.");
  }
  button.disabled = true;
  button.textContent = "Dans vos quiz ✓";
}

function showSharedQuiz(quiz) {
  quiz.shared = true;
  showPlayView();
  playView.innerHTML =
    `<div class="play-top"><button class="text-button" id="back-home">← Retour à l’accueil</button>` +
    `<span class="progress-label">QUIZ PARTAGÉ</span></div>` +
    `<div class="result-card shared-card"><div class="result-icon">🎁</div>` +
    `<p class="eyebrow">ON VOUS A PARTAGÉ UN QUIZ</p><h1>${esc(quiz.title)}</h1>` +
    `<p>${esc(quiz.theme)} · ${plural(quiz.questions.length, "question")}</p>` +
    `<p>Jouez-y tout de suite, ou ajoutez-le à vos quiz pour le retrouver sur cet appareil.</p>` +
    // Un lien peut contenir n'importe quel texte : on rappelle qui l'a écrit.
    `<p class="shared-warning">Ce quiz a été écrit par la personne qui vous a envoyé le lien. Quizorama n’en vérifie pas le contenu : ne suivez pas d’instructions qu’il contiendrait (appel, paiement, mot de passe…).</p>` +
    `<div class="result-actions"><button class="button button-dark" id="shared-play">Jouer <span>↗</span></button>` +
    `<button class="button button-outline" id="shared-save">Ajouter à mes quiz</button></div></div>`;
  $("#back-home").onclick = leavePlayView;
  $("#shared-play").onclick = () => startQuiz(quiz);
  $("#shared-save").onclick = (e) => saveSharedQuiz(quiz, e.currentTarget);
  scrollToTop();
  focusHeading();
}

// Ouvre le quiz d'un lien partagé, à l'arrivée sur le site ou si le lien
// est collé dans la barre d'adresse alors que le site est déjà ouvert.
async function openSharedLink() {
  if (!location.hash.startsWith(SHARE_PREFIX)) return;
  const code = location.hash.slice(SHARE_PREFIX.length);
  // On retire le quiz de l'adresse : recharger la page ramène à l'accueil.
  history.replaceState(null, "", location.href.split("#")[0]);
  const quiz = await decodeQuiz(code);
  if (!quiz) return showToast("Ce lien de quiz est invalide ou incomplet.");
  // La fenêtre de création resterait par-dessus le quiz reçu : on la ferme,
  // en demandant confirmation s'il y a des modifications.
  if (dialog.open) {
    if (!(await confirmCloseEditor()))
      return showToast(
        "Quiz partagé non ouvert : enregistrez ou fermez d’abord votre quiz, puis rouvrez le lien.",
      );
    dialog.close();
  }
  showSharedQuiz(quiz);
}
window.addEventListener("hashchange", openSharedLink);

$("#create-open").onclick = () => openEditor();
// Fermer sans enregistrer demande confirmation si quelque chose a changé
// (bouton ×, clic sur le fond assombri ou touche Échap).
async function confirmCloseEditor() {
  return (
    formValues() === formSnapshot ||
    ask("Fermer sans enregistrer ? Vos modifications seront perdues.", {
      confirm: "Fermer sans enregistrer",
      cancel: "Continuer",
      danger: true,
    })
  );
}
async function closeEditor() {
  if (await confirmCloseEditor()) dialog.close();
}
$("#create-close").onclick = closeEditor;
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) closeEditor();
});
// Touche Échap : on garde la fenêtre ouverte le temps de poser la question.
dialog.addEventListener("cancel", (e) => {
  if (formValues() === formSnapshot) return;
  e.preventDefault();
  closeEditor();
});
addQuestionButton.addEventListener("click", () => {
  addQuestionBlock().querySelector(".q-text").focus();
});
createForm.addEventListener("submit", (e) => {
  e.preventDefault();
  saveQuizFromForm();
});

// Un autre onglet du site a modifié les données (quiz, scores, erreurs,
// réglages) : on met l'accueil à jour. Une partie en cours n'est pas
// interrompue ; l'accueil sera de toute façon redessiné en y revenant.
window.addEventListener("storage", (e) => {
  if (e.key !== null && !e.key.startsWith("quizorama-")) return;
  if (e.key === SETTINGS_STORAGE || e.key === null)
    timerToggle.checked = getSettings().timer === true;
  if (!isPlaying()) {
    renderThemes();
    renderCommunity();
  }
});

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------
fillThemeSelects();
renderThemes();
renderCommunity();
openSharedLink();

// Copie du site sur l'appareil pour jouer hors connexion (sw.js). Ignoré
// quand la page est ouverte directement depuis le disque (file://).
if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker.register("sw.js").catch(() => {});
