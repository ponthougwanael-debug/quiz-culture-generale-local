// Choix du style du site. Chargé dans <head> pour appliquer le thème avant
// le premier affichage (pas de flash clair en mode sombre).
const THEME_STORAGE = "quizorama-theme-v1";
const THEMES = ["clair", "sombre", "ocean", "rose", "contraste"];
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

// Renvoie le thème à afficher (une valeur de THEMES).
// saved : ce qui est enregistré sur l'appareil (null à la première visite,
// "auto", un thème, ou n'importe quoi si le stockage a été modifié).
// prefersDark : true si l'appareil est réglé en mode sombre.
function resolveTheme(saved, prefersDark) {
  // Un thème choisi l'emporte ; sinon (première visite, « Automatique » ou
  // valeur inconnue) on suit le réglage de l'appareil.
  if (THEMES.includes(saved)) return saved;
  return prefersDark ? "sombre" : "clair";
}

function readTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE);
  } catch {
    return null; // stockage bloqué par le navigateur
  }
}

let choice = readTheme();

function applyTheme() {
  document.documentElement.dataset.theme = resolveTheme(
    choice,
    systemDark.matches,
  );
  // Barre du navigateur sur mobile : même couleur que le fond du style.
  const meta = document.querySelector('meta[name="theme-color"]');
  const fond = getComputedStyle(document.documentElement)
    .getPropertyValue("--paper")
    .trim();
  if (meta && fond) meta.content = fond;
}

applyTheme();
systemDark.addEventListener("change", applyTheme);

document.addEventListener("DOMContentLoaded", () => {
  const select = document.querySelector("#theme-select");
  // Style changé dans un autre onglet du site.
  window.addEventListener("storage", (e) => {
    if (e.key !== THEME_STORAGE && e.key !== null) return;
    choice = readTheme();
    select.value = THEMES.includes(choice) ? choice : "auto";
    applyTheme();
  });
  select.value = THEMES.includes(choice) ? choice : "auto";
  select.addEventListener("change", () => {
    choice = select.value;
    try {
      localStorage.setItem(THEME_STORAGE, choice);
    } catch {
      // le choix reste valable jusqu'à la fermeture de la page
    }
    applyTheme();
  });
});
