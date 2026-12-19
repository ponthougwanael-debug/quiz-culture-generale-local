// Mise en ligne sur Cloudflare : seuls les fichiers du site sont publiés.
const { test, expect } = require("@playwright/test");
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const racine = path.resolve(__dirname, "..");

// Fichiers qui doivent être en ligne (le reste du dépôt ne doit pas l'être).
const SITE = [
  "index.html",
  "app.js",
  "data.js",
  "theme.js", // choix du style
  "styles.css",
  "favicon.svg",
  "apple-touch-icon.png",
  "apercu-partage.png",
  "manifest.webmanifest", // application installable
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "sw.js", // fonctionnement hors connexion
  "_headers", // lu par Cloudflare pour les en-têtes de sécurité
];
const estDuSite = (f) => SITE.includes(f) || f.startsWith("fonts/");

// Motifs de .assetsignore : un nom exclut ce fichier ou tout ce dossier.
const motifs = fs
  .readFileSync(path.join(racine, ".assetsignore"), "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));
const estExclu = (f) => motifs.some((m) => f === m || f.startsWith(`${m}/`));

test("seuls les fichiers du site sont mis en ligne", () => {
  const fichiers = execSync("git ls-files", { cwd: racine, encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
  // Les fichiers du site ne sont jamais exclus…
  expect(fichiers.filter((f) => estDuSite(f) && estExclu(f))).toEqual([]);
  // … et tout autre fichier du dépôt l'est (y compris les nouveaux).
  expect(fichiers.filter((f) => !estDuSite(f) && !estExclu(f))).toEqual([]);
  // Dossiers créés par les outils, absents du dépôt mais présents au build.
  for (const dossier of ["node_modules", ".git", "test-results"])
    expect(estExclu(`${dossier}/x`), dossier).toBe(true);
});

test("la configuration Cloudflare sert le dépôt avec ses exclusions", () => {
  // wrangler.jsonc accepte les commentaires : on les retire avant de lire.
  const texte = fs
    .readFileSync(path.join(racine, "wrangler.jsonc"), "utf8")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/,(\s*[}\]])/g, "$1");
  const config = JSON.parse(texte);
  expect(config.name).toBe("quiz-culture-generale-local");
  expect(config.assets.directory).toBe("./");
  expect(config.main).toBeUndefined(); // site statique, sans code serveur
});

test("l'adresse du site est la même partout", () => {
  const lire = (f) => fs.readFileSync(path.join(racine, f), "utf8");
  const adresse = "https://quiz-culture-generale-local.com/";
  // Balises d'aperçu de index.html (canonical, og:url, og:image)…
  const index = lire("index.html");
  const adresses = [
    ...index.matchAll(/(?:href|content)="(https:\/\/[^"]+)"/g),
  ].map((m) => m[1].replace(/apercu-partage\.png$/, ""));
  expect(adresses.length).toBe(3);
  for (const a of adresses) expect(a).toBe(adresse);
  // Plus aucune balise d'aperçu ne pointe vers l'adresse *.workers.dev.
  expect(index).not.toContain("workers.dev");
  // … et lien du README.
  expect(lire("README.md")).toContain(adresse.slice(0, -1));
  // L'ancienne adresse, qui contenait un nom de personne, a disparu.
  const fichiers = execSync("git ls-files", { cwd: racine, encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.(html|js|md|json|jsonc)$/.test(f))
    .filter((f) => f !== "tests/hebergement.spec.js"); // ce test la cite
  for (const f of fichiers)
    expect(lire(f), f).not.toContain("ponthou-gwanael.workers.dev");
});
