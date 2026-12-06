'use strict';

const THEME_INFO = [
  { name: 'Histoire', icon: '🏺', count: 'Voyagez dans le temps' },
  { name: 'Sciences', icon: '🔭', count: 'Explorez les découvertes' },
  { name: 'Géographie', icon: '🌍', count: 'Partez à la découverte' },
  { name: 'Arts & culture', icon: '🎨', count: 'Cultivez votre curiosité' },
  { name: 'Sport', icon: '🏆', count: 'Testez votre esprit sportif' },
];

const QUIZZES = [
  { id: 'history', title: 'Petite histoire du monde', theme: 'Histoire', questions: [
    { q: 'Quelle civilisation a construit le Machu Picchu ?', options: ['Les Aztèques','Les Incas','Les Mayas','Les Olmèques'], answer: 'Les Incas', fact: 'Le Machu Picchu fut construit par les Incas au XVe siècle.' },
    { q: 'En quelle année a débuté la Révolution française ?', options: ['1776','1789','1799','1815'], answer: '1789', fact: 'La prise de la Bastille, le 14 juillet 1789, marque le début de la Révolution.' },
    { q: 'Qui fut le premier empereur romain ?', options: ['Jules César','Néron','Auguste','Trajan'], answer: 'Auguste', fact: 'Auguste, né Octave, est devenu le premier empereur romain en 27 av. J.-C.' },
    { q: 'Quel navire a coulé lors de son voyage inaugural en 1912 ?', options: ['Lusitania','Britannic','Titanic','Olympic'], answer: 'Titanic', fact: 'Le Titanic a heurté un iceberg dans l’Atlantique Nord, le 14 avril 1912.' },
  ]},
  { id: 'science', title: 'Sciences étonnantes', theme: 'Sciences', questions: [
    { q: 'Quelle planète est surnommée la planète rouge ?', options: ['Vénus','Mars','Jupiter','Mercure'], answer: 'Mars', fact: 'La poussière riche en oxyde de fer donne à Mars sa couleur rougeâtre.' },
    { q: 'Quel est le plus grand organe du corps humain ?', options: ['Le foie','Le cerveau','La peau','Les poumons'], answer: 'La peau', fact: 'La peau couvre environ 2 m² et protège tout notre corps.' },
    { q: 'Quel gaz les plantes absorbent-elles principalement ?', options: ['Oxygène','Azote','Dioxyde de carbone','Hélium'], answer: 'Dioxyde de carbone', fact: 'Les plantes utilisent le CO₂ dans la photosynthèse.' },
    { q: 'Combien de cœurs possède une pieuvre ?', options: ['Un','Deux','Trois','Quatre'], answer: 'Trois', fact: 'Deux cœurs pompent le sang vers les branchies et le troisième vers le reste du corps.' },
  ]},
  { id: 'geography', title: 'La planète en questions', theme: 'Géographie', questions: [
    { q: 'Quelle est la capitale du Canada ?', options: ['Toronto','Montréal','Ottawa','Vancouver'], answer: 'Ottawa', fact: 'Ottawa est devenue la capitale du Canada en 1857.' },
    { q: 'Quel est le plus long fleuve du monde ?', options: ['Le Nil','L’Amazone','Le Yangtsé','Le Mississippi'], answer: 'Le Nil', fact: 'Le Nil est généralement considéré comme le plus long fleuve, avec environ 6 650 km.' },
    { q: 'Dans quel pays se trouve la ville de Kyoto ?', options: ['Chine','Corée du Sud','Japon','Thaïlande'], answer: 'Japon', fact: 'Kyoto fut la capitale du Japon pendant plus de mille ans.' },
    { q: 'Quel est le plus petit pays du monde ?', options: ['Monaco','Nauru','Saint-Marin','Le Vatican'], answer: 'Le Vatican', fact: 'La Cité du Vatican couvre environ 0,49 km².' },
  ]},
  { id: 'culture', title: 'Arts, images et idées', theme: 'Arts & culture', questions: [
    { q: 'Qui a peint La Nuit étoilée ?', options: ['Claude Monet','Vincent van Gogh','Pablo Picasso','Salvador Dalí'], answer: 'Vincent van Gogh', fact: 'Van Gogh a peint La Nuit étoilée en 1889, depuis sa chambre à Saint-Rémy-de-Provence.' },
    { q: 'Quel instrument compte traditionnellement 88 touches ?', options: ['L’orgue','Le clavecin','Le piano','L’accordéon'], answer: 'Le piano', fact: 'Un piano moderne standard possède 88 touches : 52 blanches et 36 noires.' },
    { q: 'Quel est le nom du célèbre détective créé par Conan Doyle ?', options: ['Hercule Poirot','Sherlock Holmes','Arsène Lupin','Philip Marlowe'], answer: 'Sherlock Holmes', fact: 'Sherlock Holmes fait sa première apparition en 1887 dans Une étude en rouge.' },
    { q: 'Quel musée abrite la Joconde ?', options: ['Le Prado','Le British Museum','Le Louvre','Le musée d’Orsay'], answer: 'Le Louvre', fact: 'La Joconde est exposée au musée du Louvre, à Paris.' },
  ]},
  { id: 'sport', title: 'À fond le sport !', theme: 'Sport', questions: [
    { q: 'Combien de joueurs une équipe de football aligne-t-elle sur le terrain ?', options: ['9','10','11','12'], answer: '11', fact: 'Chaque équipe peut aligner onze joueurs sur le terrain, gardien compris.' },
    { q: 'Tous les combien d’années ont lieu les Jeux olympiques d’été ?', options: ['Deux ans','Trois ans','Quatre ans','Cinq ans'], answer: 'Quatre ans', fact: 'Les Jeux d’été et d’hiver alternent, chacun revenant tous les quatre ans.' },
    { q: 'Dans quel sport utilise-t-on un volant ?', options: ['Le squash','Le badminton','Le tennis de table','Le pickleball'], answer: 'Le badminton', fact: 'Le volant, ou shuttlecock, est projeté à grande vitesse au badminton.' },
    { q: 'Quelle est la distance officielle d’un marathon ?', options: ['40 km','41,5 km','42,195 km','45 km'], answer: '42,195 km', fact: 'La distance officielle a été fixée à 42,195 km lors des Jeux olympiques de Londres en 1908.' },
  ]},
];

const STORAGE = 'quizorama-community-v1';
const MAX_COMMUNITY_QUIZZES = 100;
const MAX_QUESTIONS = 20;
const MAX_TEXT = 500;
let current = null;
let questionIndex = 0;
let score = 0;
let locked = false;
const themeGrid = document.querySelector('#theme-grid');
const communityGrid = document.querySelector('#community-grid');
const playView = document.querySelector('#play-view');
const main = document.querySelector('#app');
const dialog = document.querySelector('#create-dialog');

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}
function setText(node, text) { node.textContent = String(text ?? ''); }
function isShortText(value, max = MAX_TEXT) { return typeof value === 'string' && value.trim().length > 0 && value.length <= max; }
function validQuiz(q) {
  return !!q && typeof q === 'object' && isShortText(q.id, 100) && isShortText(q.title, 60) && isShortText(q.theme, 40) && Array.isArray(q.questions) && q.questions.length > 0 && q.questions.length <= MAX_QUESTIONS && q.questions.every(item => item && typeof item === 'object' && isShortText(item.q, 180) && isShortText(item.answer, 100) && Array.isArray(item.options) && item.options.length >= 2 && item.options.length <= 4 && item.options.every(option => isShortText(option, 100)) && item.options.includes(item.answer) && (item.fact === undefined || (typeof item.fact === 'string' && item.fact.length <= MAX_TEXT)));
}
function getCommunity() {
  try {
    const raw = localStorage.getItem(STORAGE);
    if (!raw || raw.length > 1_000_000) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(validQuiz).slice(0, MAX_COMMUNITY_QUIZZES);
  } catch { return []; }
}
function backHome() {
  current = null;
  playView.classList.add('hidden');
  main.classList.remove('hidden');
  renderCommunity();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function showToast(text) {
  const toast = document.querySelector('#toast');
  setText(toast, text);
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 2600);
}
function makeQuizCard(q, start) {
  const card = el('article', undefined, 'quiz-card');
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  const meta = el('div', undefined, 'quiz-meta');
  const tag = el('span', q.theme, 'tag');
  const count = el('span', `${q.questions.length} question${q.questions.length === 1 ? '' : 's'}`, 'quiz-count');
  meta.append(tag, count);
  card.append(meta, el('h3', q.title), el('p', 'Créé sur cet appareil'), el('span', '↗', 'quiz-play'));
  card.addEventListener('click', start);
  card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); start(); } });
  return card;
}
function renderThemes() {
  themeGrid.replaceChildren();
  for (const theme of THEME_INFO) {
    const card = el('article', undefined, 'theme-card');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Jouer aux quiz de ${theme.name}`);
    card.dataset.theme = theme.name;
    card.append(el('span', theme.icon, 'theme-icon'), el('strong', theme.name), el('small', theme.count), el('span', '↗', 'theme-arrow'));
    card.addEventListener('click', () => showTheme(theme.name));
    card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); showTheme(theme.name); } });
    themeGrid.append(card);
  }
}
function renderCommunity() {
  const quizzes = getCommunity();
  communityGrid.replaceChildren();
  if (!quizzes.length) {
    const empty = el('div', undefined, 'empty-state');
    empty.append(el('strong', 'Votre coin est encore tout neuf.'), document.createTextNode('Créez un quiz maison pour le voir apparaître ici.'));
    communityGrid.append(empty);
    return;
  }
  quizzes.forEach((quiz, index) => communityGrid.append(makeQuizCard(quiz, () => startQuiz(getCommunity()[index]))));
}
function showTheme(theme) {
  const quizzes = QUIZZES.filter(quiz => quiz.theme === theme);
  if (quizzes.length === 1) { startQuiz(quizzes[0]); return; }
  playView.replaceChildren();
  playView.classList.remove('hidden');
  main.classList.add('hidden');
  const top = el('div', undefined, 'play-top');
  const back = el('button', '← Retour à l’accueil', 'text-button');
  back.type = 'button'; back.addEventListener('click', backHome);
  top.append(back, el('span', 'CHOISIR UN QUIZ', 'progress-label'));
  playView.append(top, el('p', theme.toUpperCase(), 'eyebrow'), el('h1', 'À vous de choisir.'));
  const grid = el('div', undefined, 'quiz-grid');
  grid.style.marginTop = '24px';
  quizzes.forEach(quiz => grid.append(makeQuizCard(quiz, () => startQuiz(quiz))));
  playView.append(grid);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function startQuiz(quiz) {
  if (!validQuiz(quiz)) { showToast('Ce quiz est invalide ou indisponible.'); return; }
  current = quiz; questionIndex = 0; score = 0; locked = false;
  main.classList.add('hidden'); playView.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderQuestion();
}
function renderQuestion() {
  if (!validQuiz(current) || questionIndex >= current.questions.length) { backHome(); return; }
  const q = current.questions[questionIndex];
  locked = false;
  playView.replaceChildren();
  const top = el('div', undefined, 'play-top');
  const quit = el('button', '← Quitter le quiz', 'text-button');
  quit.type = 'button'; quit.addEventListener('click', backHome);
  top.append(quit, el('span', `${questionIndex + 1} / ${current.questions.length}`, 'progress-label'));
  const track = el('div', undefined, 'progress-track');
  const fill = el('div', undefined, 'progress-fill'); fill.style.width = `${questionIndex / current.questions.length * 100}%`; track.append(fill);
  const answers = el('div', undefined, 'answer-grid');
  q.options.forEach((answer, index) => {
    const button = el('button', undefined, 'answer-option'); button.type = 'button'; button.dataset.answerIndex = String(index);
    button.append(el('span', String.fromCharCode(65 + index)), document.createTextNode(answer));
    button.querySelector('span').style.cssText = 'color:#9a9b92;margin-right:10px';
    button.addEventListener('click', () => chooseAnswer(index)); answers.append(button);
  });
  const feedback = el('p', '', 'feedback'); feedback.id = 'feedback'; feedback.setAttribute('aria-live', 'polite');
  const next = el('button', undefined, 'button button-dark next-button hidden'); next.type = 'button'; next.id = 'next';
  next.append(document.createTextNode(questionIndex === current.questions.length - 1 ? 'Voir mon résultat ' : 'Question suivante '), el('span', '→'));
  next.addEventListener('click', () => { if (questionIndex < current.questions.length - 1) { questionIndex++; renderQuestion(); } else renderResult(); });
  playView.append(top, track, el('p', current.theme.toUpperCase(), 'eyebrow'), el('h1', q.q), answers, feedback, next);
}
function chooseAnswer(index) {
  if (locked || !current) return;
  locked = true;
  const q = current.questions[questionIndex];
  const correctIndex = q.options.indexOf(q.answer);
  if (index === correctIndex) score++;
  playView.querySelectorAll('.answer-option').forEach((button, i) => {
    button.disabled = true;
    if (i === correctIndex) button.classList.add('correct');
    if (i === index && i !== correctIndex) button.classList.add('incorrect');
  });
  const feedback = document.querySelector('#feedback');
  feedback.className = `feedback ${index === correctIndex ? 'ok' : 'no'}`;
  setText(feedback, `${index === correctIndex ? 'Bien joué ! ' : 'Pas tout à fait. '}${q.fact || `La bonne réponse était : ${q.answer}`}`);
  document.querySelector('#next').classList.remove('hidden');
}
function renderResult() {
  const total = current.questions.length;
  const percent = Math.round(score / total * 100);
  const message = percent === 100 ? 'Incroyable, sans faute !' : percent >= 70 ? 'Bravo, vous en savez un rayon !' : percent >= 40 ? 'Bien joué, votre curiosité grandit !' : 'Chaque quiz est une nouvelle découverte !';
  const card = el('div', undefined, 'result-card');
  card.append(el('div', percent === 100 ? '🏆' : percent >= 50 ? '🎉' : '🌱', 'result-icon'));
  const eyebrow = el('p', `QUIZ TERMINÉ · ${current.title.toUpperCase()}`, 'eyebrow');
  card.append(eyebrow, el('h1', message), el('div', `${score} / ${total}`, 'result-score'));
  const description = el('p'); description.append(document.createTextNode(`${percent}% de bonnes réponses.`), document.createElement('br'), document.createTextNode('Gardez votre score en tête : il reste sur cet appareil.'));
  card.append(description);
  const section = el('section', undefined, 'result-wikipedia');
  section.append(el('h2', 'Envie d’en savoir davantage ?'), el('p', 'Explorez les réponses sur Wikipédia :'));
  const list = el('ul');
  current.questions.forEach(q => {
    const li = el('li'); const link = el('a', `${q.answer} ↗`);
    link.href = `https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(q.answer)}`;
    link.target = '_blank'; link.rel = 'noopener noreferrer'; li.append(link); list.append(li);
  });
  section.append(list); card.append(section);
  const actions = el('div', undefined, 'result-actions');
  const replay = el('button', 'Rejouer ↻', 'button button-dark'); replay.type = 'button'; replay.id = 'replay'; replay.addEventListener('click', () => startQuiz(current));
  const home = el('button', 'Retour à l’accueil', 'button button-outline'); home.type = 'button'; home.id = 'home'; home.addEventListener('click', backHome);
  actions.append(replay, home); card.append(actions);
  playView.replaceChildren(card);
}

document.querySelector('#create-open').addEventListener('click', () => dialog.showModal());
document.querySelector('#create-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
document.querySelector('#create-form').addEventListener('submit', event => {
  event.preventDefault();
  const title = document.querySelector('#quiz-title').value.trim();
  const theme = document.querySelector('#quiz-theme').value;
  const question = document.querySelector('#question-text').value.trim();
  const answer = document.querySelector('#question-answer').value.trim();
  const distractors = [...new Set(document.querySelector('#question-options').value.split(',').map(value => value.trim()).filter(Boolean))].filter(value => value !== answer).slice(0, 3);
  if (!isShortText(title, 60) || !isShortText(theme, 40) || !isShortText(question, 180) || !isShortText(answer, 100) || distractors.length < 2) {
    showToast('Vérifiez les champs et ajoutez au moins deux réponses différentes.'); return;
  }
  const options = [answer, ...distractors].sort(() => Math.random() - 0.5);
  const quiz = { id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title, theme, questions: [{ q: question, options, answer, fact: `La bonne réponse est : ${answer}` }] };
  const quizzes = getCommunity().filter(item => item.id !== quiz.id);
  if (quizzes.length >= MAX_COMMUNITY_QUIZZES) { showToast('Limite de quiz locaux atteinte.'); return; }
  quizzes.unshift(quiz);
  try {
    const serialized = JSON.stringify(quizzes);
    if (serialized.length > 1_000_000) throw new Error('storage limit');
    localStorage.setItem(STORAGE, serialized);
  } catch { showToast('Enregistrement impossible : espace de stockage indisponible ou plein.'); return; }
  event.target.reset(); dialog.close(); renderCommunity(); showToast('Quiz enregistré sur cet appareil.');
  document.querySelector('#communaute').scrollIntoView({ behavior: 'smooth' });
});

renderThemes();
renderCommunity();
