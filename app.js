const STORAGE = "quizorama-community-v1";
const SCORES_STORAGE = "quizorama-scores-v1";
let current = null,
  currentOptions = [],
  questionIndex = 0,
  score = 0,
  locked = false;
const themeGrid = document.querySelector("#theme-grid"),
  communityGrid = document.querySelector("#community-grid"),
  playView = document.querySelector("#play-view"),
  main = document.querySelector("#app"),
  dialog = document.querySelector("#create-dialog"),
  communitySearch = document.querySelector("#community-search"),
  communityTheme = document.querySelector("#community-theme"),
  communityStatus = document.querySelector("#community-status");
function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}
const isText = (v) => typeof v === "string" && v.trim() !== "";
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
function getCommunity() {
  const list = readStorage(STORAGE, []);
  return Array.isArray(list) ? list.filter(isValidQuiz) : [];
}
function getScores() {
  const scores = readStorage(SCORES_STORAGE, {});
  return scores && typeof scores === "object" && !Array.isArray(scores)
    ? scores
    : {};
}
function getBestScore(quizId) {
  const best = getScores()[quizId];
  return best && Number.isInteger(best.score) && Number.isInteger(best.total)
    ? best
    : null;
}
// Enregistre le score s'il bat le précédent record (en pourcentage).
// Renvoie l'ancien record (ou null) pour pouvoir féliciter le joueur.
function saveBestScore(quizId, newScore, total) {
  const previous = getBestScore(quizId);
  if (!previous || newScore / total > previous.score / previous.total) {
    const scores = getScores();
    scores[quizId] = { score: newScore, total };
    try {
      localStorage.setItem(SCORES_STORAGE, JSON.stringify(scores));
    } catch {
      // Stockage indisponible (navigation privée, quota) : on continue sans.
    }
  }
  return previous;
}
function deleteBestScore(quizId) {
  const scores = getScores();
  if (!(quizId in scores)) return;
  delete scores[quizId];
  try {
    localStorage.setItem(SCORES_STORAGE, JSON.stringify(scores));
  } catch {
    // Stockage indisponible : rien à faire.
  }
}
function bestScoreText(quizId) {
  const best = getBestScore(quizId);
  return best ? `Meilleur score : ${best.score} / ${best.total}` : "";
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
function renderThemes() {
  themeGrid.innerHTML = THEME_INFO.map(
    (t) =>
      `<article class="theme-card" data-theme="${esc(t.name)}" tabindex="0" role="button" aria-label="Jouer aux quiz de ${esc(t.name)}"><span class="theme-icon">${t.icon}</span><strong>${esc(t.name)}</strong><small>${esc(t.count)}</small>${themeBestScore(t.name)}<span class="theme-arrow">↗</span></article>`,
  ).join("");
  themeGrid.querySelectorAll(".theme-card").forEach((el) => {
    el.addEventListener("click", () => showTheme(el.dataset.theme));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        showTheme(el.dataset.theme);
      }
    });
  });
}
function renderCommunity() {
  const qs = getCommunity(),
    term = communitySearch.value.trim().toLocaleLowerCase("fr"),
    theme = communityTheme.value;
  const filtered = qs.filter(
    (q) =>
      (!theme || q.theme === theme) &&
      (!term ||
        q.title.toLocaleLowerCase("fr").includes(term) ||
        q.theme.toLocaleLowerCase("fr").includes(term)),
  );
  communityStatus.textContent = filtered.length
    ? `${filtered.length} quiz affiché${filtered.length > 1 ? "s" : ""}${filtered.length !== qs.length ? " sur " + qs.length : ""}.`
    : qs.length
      ? "Aucun quiz ne correspond à votre recherche."
      : "";
  if (!filtered.length) {
    communityGrid.innerHTML = qs.length
      ? '<div class="empty-state"><strong>Aucun résultat.</strong>Essayez un autre mot ou changez le thème.</div>'
      : '<div class="empty-state"><strong>Votre coin est encore tout neuf.</strong>Créez un quiz maison pour le voir apparaître ici.</div>';
    return;
  }
  communityGrid.innerHTML = filtered
    .map(
      (q) =>
        `<article class="quiz-card community-card" data-id="${esc(q.id)}"><div class="quiz-meta"><span class="tag">${esc(q.theme)}</span><span class="quiz-count">${q.questions.length} question${q.questions.length > 1 ? "s" : ""}</span></div><h3>${esc(q.title)}</h3><p>${esc(bestScoreText(q.id) || "Créé sur cet appareil")}</p><div class="card-actions"><button class="button button-dark card-play" type="button" data-action="play">Jouer <span>↗</span></button><button class="text-button" type="button" data-action="edit" aria-label="Modifier le quiz ${esc(q.title)}">Modifier</button><button class="text-button danger" type="button" data-action="delete" aria-label="Supprimer le quiz ${esc(q.title)}">Supprimer</button></div></article>`,
    )
    .join("");
}
// Un seul écouteur pour tous les boutons des cartes communautaires.
communityGrid.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;
  const quiz = getCommunity().find(
    (q) => q.id === button.closest(".quiz-card").dataset.id,
  );
  if (!quiz) return;
  if (button.dataset.action === "play") startQuiz(quiz);
  else if (button.dataset.action === "edit") openEditor(quiz);
  else if (button.dataset.action === "delete") deleteQuiz(quiz);
});
function showTheme(theme) {
  const available = QUIZZES.filter((q) => q.theme === theme);
  if (available.length === 1) {
    startQuiz(available[0]);
    return;
  }
  showPlayView();
  playView.innerHTML = `<div class="play-top"><button class="text-button" id="back-home">← Retour à l’accueil</button><span class="progress-label">CHOISIR UN QUIZ</span></div><p class="eyebrow">${esc(theme.toUpperCase())}</p><h1>À vous de choisir.</h1><div class="quiz-grid" style="margin-top:24px">${available.map((q) => `<article class="quiz-card" tabindex="0" role="button" data-id="${q.id}"><div class="quiz-meta"><span class="tag">${esc(q.theme)}</span><span class="quiz-count">${q.questions.length} questions</span></div><h3>${esc(q.title)}</h3><p>${esc(bestScoreText(q.id) || "Quiz préparé pour vous")}</p><span class="quiz-play">↗</span></article>`).join("")}</div>`;
  document.querySelector("#back-home").onclick = leavePlayView;
  playView.querySelectorAll(".quiz-card").forEach((el) => {
    const start = () => startQuiz(QUIZZES.find((q) => q.id === el.dataset.id));
    el.addEventListener("click", start);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        start();
      }
    });
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function startQuiz(q) {
  if (!q || !q.questions?.length) return;
  current = q;
  questionIndex = 0;
  score = 0;
  locked = false;
  currentOptions = q.questions.map((question) => shuffle(question.options));
  showPlayView();
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderQuestion();
}
function renderQuestion() {
  const q = current.questions[questionIndex];
  locked = false;
  playView.innerHTML = `<div class="play-top"><button class="text-button" id="quit">← Quitter le quiz</button><span class="progress-label">${questionIndex + 1} / ${current.questions.length}</span></div><div class="progress-track"><div class="progress-fill" style="width:${(questionIndex / current.questions.length) * 100}%"></div></div><p class="eyebrow">${esc(current.theme.toUpperCase())}</p><h1>${esc(q.q)}</h1><div class="answer-grid">${currentOptions[questionIndex].map((a, i) => `<button class="answer-option" data-answer="${esc(a)}"><span style="color:#9a9b92;margin-right:10px">${String.fromCharCode(65 + i)}</span>${esc(a)}</button>`).join("")}</div><p class="feedback" id="feedback" aria-live="polite"></p><button class="button button-dark next-button hidden" id="next">${questionIndex === current.questions.length - 1 ? "Voir mon résultat" : "Question suivante"} <span>→</span></button>`;
  document.querySelector("#quit").onclick = leavePlayView;
  playView
    .querySelectorAll(".answer-option")
    .forEach((b) => (b.onclick = () => chooseAnswer(b)));
  document.querySelector("#next").onclick = () => {
    if (questionIndex < current.questions.length - 1) {
      questionIndex++;
      renderQuestion();
    } else renderResult();
  };
}
function chooseAnswer(button) {
  if (locked) return;
  locked = true;
  const q = current.questions[questionIndex],
    correct = button.dataset.answer === q.answer;
  if (correct) score++;
  playView.querySelectorAll(".answer-option").forEach((b) => {
    b.disabled = true;
    if (b.dataset.answer === q.answer) b.classList.add("correct");
  });
  if (!correct) button.classList.add("incorrect");
  const fb = document.querySelector("#feedback");
  fb.className = "feedback " + (correct ? "ok" : "no");
  fb.innerHTML =
    (correct ? "Bien joué ! " : "Pas tout à fait. ") +
    esc(q.fact || `La bonne réponse était : ${q.answer}`);
  document.querySelector("#next").classList.remove("hidden");
}
function renderResult() {
  const percent = Math.round((score / current.questions.length) * 100),
    message =
      percent === 100
        ? "Incroyable, sans faute !"
        : percent >= 70
          ? "Bravo, vous en savez un rayon !"
          : percent >= 40
            ? "Bien joué, votre curiosité grandit !"
            : "Chaque quiz est une nouvelle découverte !";
  const total = current.questions.length,
    previous = saveBestScore(current.id, score, total),
    isRecord = previous && score / total > previous.score / previous.total,
    best = getBestScore(current.id),
    recordText = isRecord
      ? `Nouveau record ! Votre ancien meilleur score était de ${previous.score} / ${previous.total}.`
      : previous
        ? `Votre meilleur score : ${best.score} / ${best.total}.`
        : "Premier score enregistré sur cet appareil.";
  const wikipediaLinks = current.questions
    .map((q) => {
      const searchTerm = q.wiki || q.answer;
      const url =
        "https://fr.wikipedia.org/w/index.php?search=" +
        encodeURIComponent(searchTerm);
      return `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${esc(searchTerm)} <span aria-hidden="true">↗</span></a></li>`;
    })
    .join("");
  playView.innerHTML = `<div class="result-card"><div class="result-icon">${percent === 100 ? "🏆" : percent >= 50 ? "🎉" : "🌱"}</div><p class="eyebrow">QUIZ TERMINÉ · ${esc(current.title.toUpperCase())}</p><h1>${message}</h1><div class="result-score">${score} / ${current.questions.length}</div><p>${percent}% de bonnes réponses.<br>${esc(recordText)}</p><section class="result-wikipedia"><h2>Envie d’en savoir davantage ?</h2><p>Explorez les réponses sur Wikipédia :</p><ul>${wikipediaLinks}</ul></section><div class="result-actions"><button class="button button-dark" id="replay">Rejouer <span>↻</span></button><button class="button button-outline" id="home">Retour à l’accueil</button></div></div>`;
  document.querySelector("#replay").onclick = () => startQuiz(current);
  document.querySelector("#home").onclick = leavePlayView;
}
const isPlaying = () => !playView.classList.contains("hidden");
// Entrer dans la vue de jeu ajoute une étape à l'historique du navigateur,
// pour que le bouton « Précédent » ramène à l'accueil au lieu de quitter le site.
function showPlayView() {
  if (!isPlaying()) history.pushState({ view: "play" }, "");
  main.classList.add("hidden");
  playView.classList.remove("hidden");
}
function showHome() {
  playView.classList.add("hidden");
  main.classList.remove("hidden");
  renderThemes();
  renderCommunity();
}
function backHome() {
  showHome();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
// Boutons « Quitter » / « Retour » : on revient dans l'historique si possible,
// pour ne pas laisser une étape « jeu » fantôme derrière soi.
function leavePlayView() {
  if (history.state?.view === "play") history.back();
  else backHome();
}
window.addEventListener("popstate", () => {
  if (isPlaying()) backHome();
});
// Liens du menu, du logo et du pied de page pendant une partie :
// on réaffiche l'accueil avant que le navigateur ne fasse défiler vers l'ancre.
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (link && isPlaying()) showHome();
});
function showToast(text) {
  const t = document.querySelector("#toast");
  t.textContent = text;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}
// ---------------------------------------------------------------------------
// Création, modification et suppression des quiz communautaires
// ---------------------------------------------------------------------------
const MAX_QUESTIONS = 20;
const createForm = document.querySelector("#create-form"),
  questionList = document.querySelector("#question-list"),
  addQuestionButton = document.querySelector("#add-question"),
  formError = document.querySelector("#form-error");
let editingId = null,
  fieldCounter = 0;

function lower(text) {
  return text.toLocaleLowerCase("fr");
}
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
  const answer = question?.answer ?? "";
  const others = question
    ? question.options.filter((o) => o !== question.answer).join(", ")
    : "";
  const fact =
    question && question.fact !== defaultFact(question.answer)
      ? question.fact
      : "";
  const block = document.createElement("fieldset");
  block.className = "question-block";
  block.innerHTML = `<legend></legend><button class="text-button remove-question" type="button">Retirer</button><label for="q-text-${n}">Votre question</label><input id="q-text-${n}" class="q-text" maxlength="180" placeholder="Ex. Quelle planète est surnommée la planète rouge ?" required><label for="q-answer-${n}">Bonne réponse</label><input id="q-answer-${n}" class="q-answer" maxlength="100" placeholder="Ex. Mars" required><label for="q-options-${n}">Autres réponses (séparées par des virgules)</label><input id="q-options-${n}" class="q-options" maxlength="200" placeholder="Vénus, Jupiter, Mercure" required><label for="q-fact-${n}">Explication <span class="optional">(facultative)</span></label><input id="q-fact-${n}" class="q-fact" maxlength="220" placeholder="Ex. Sa poussière riche en fer lui donne sa couleur.">`;
  // Valeurs posées via .value : pas d'injection de HTML possible.
  block.querySelector(".q-text").value = question?.q ?? "";
  block.querySelector(".q-answer").value = answer;
  block.querySelector(".q-options").value = others;
  block.querySelector(".q-fact").value = fact ?? "";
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
    block.querySelector("legend").textContent = `Question ${i + 1}`;
    block.querySelector(".remove-question").hidden = blocks.length === 1;
    block
      .querySelector(".remove-question")
      .setAttribute("aria-label", `Retirer la question ${i + 1}`);
  });
  addQuestionButton.hidden = blocks.length >= MAX_QUESTIONS;
}
function openEditor(quiz = null) {
  editingId = quiz?.id ?? null;
  createForm.reset();
  formError.textContent = "";
  questionList.innerHTML = "";
  document.querySelector("#create-heading").textContent = quiz
    ? "Modifier le quiz"
    : "Créer un quiz";
  document.querySelector("#create-submit").firstChild.textContent = quiz
    ? "Enregistrer les modifications "
    : "Enregistrer mon quiz ";
  if (quiz) {
    document.querySelector("#quiz-title").value = quiz.title;
    document.querySelector("#quiz-theme").value = quiz.theme;
    quiz.questions.forEach((q) => addQuestionBlock(q));
  } else addQuestionBlock();
  dialog.showModal();
}
function showFormError(message, field) {
  formError.textContent = message;
  field?.focus();
}
function saveCommunity(list) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
function deleteQuiz(quiz) {
  if (
    !confirm(
      `Supprimer le quiz « ${quiz.title} » ? Cette action est définitive.`,
    )
  )
    return;
  if (!saveCommunity(getCommunity().filter((q) => q.id !== quiz.id))) {
    showToast("Impossible de modifier les données de ce navigateur.");
    return;
  }
  deleteBestScore(quiz.id);
  renderCommunity();
  showToast("Le quiz a été supprimé.");
}

document.querySelector("#create-open").onclick = () => openEditor();
document.querySelector("#create-close").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});
addQuestionButton.addEventListener("click", () => {
  addQuestionBlock().querySelector(".q-text").focus();
});
communitySearch.addEventListener("input", renderCommunity);
communityTheme.addEventListener("change", renderCommunity);
createForm.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.textContent = "";
  const title = document.querySelector("#quiz-title").value.trim(),
    theme = document.querySelector("#quiz-theme").value,
    blocks = [...questionList.querySelectorAll(".question-block")],
    questions = [];
  if (!title)
    return showFormError(
      "Donnez un titre à votre quiz.",
      document.querySelector("#quiz-title"),
    );
  for (const [i, block] of blocks.entries()) {
    const field = (cls) => block.querySelector(cls),
      q = field(".q-text").value.trim(),
      answer = field(".q-answer").value.trim(),
      distractors = parseDistractors(field(".q-options").value, answer),
      fact = field(".q-fact").value.trim();
    if (!q)
      return showFormError(
        `Question ${i + 1} : écrivez la question.`,
        field(".q-text"),
      );
    if (!answer)
      return showFormError(
        `Question ${i + 1} : indiquez la bonne réponse.`,
        field(".q-answer"),
      );
    if (distractors.length < 2)
      return showFormError(
        `Question ${i + 1} : ajoutez au moins deux autres réponses, différentes de la bonne réponse.`,
        field(".q-options"),
      );
    questions.push({
      q,
      options: [answer, ...distractors.slice(0, 3)],
      answer,
      fact: fact || defaultFact(answer),
    });
  }
  const list = getCommunity();
  const existing = list.find((q) => q.id === editingId);
  if (existing) {
    // Si les questions changent, l'ancien meilleur score n'a plus de sens.
    if (JSON.stringify(existing.questions) !== JSON.stringify(questions))
      deleteBestScore(existing.id);
    Object.assign(existing, { title, theme, questions });
  } else list.unshift({ id: `local-${Date.now()}`, title, theme, questions });
  if (!saveCommunity(list))
    return showFormError("Impossible d’enregistrer dans ce navigateur.");
  dialog.close();
  renderCommunity();
  showToast(
    existing
      ? "Vos modifications ont été enregistrées."
      : "Votre quiz a bien été enregistré sur cet appareil.",
  );
  document.querySelector("#communaute").scrollIntoView({ behavior: "smooth" });
});
renderThemes();
renderCommunity();
