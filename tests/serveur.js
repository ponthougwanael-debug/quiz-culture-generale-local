// Petit serveur statique pour les tests, sans dépendance.
// Il applique les en-têtes du fichier _headers (dont la politique de
// sécurité CSP), comme le fait Cloudflare Pages une fois le site en ligne.
// Usage : node tests/serveur.js [port]
const http = require("http");
const fs = require("fs");
const path = require("path");

const racine = path.resolve(__dirname, "..");
const port = Number(process.argv[2]) || 4173;
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
};

// Lit les en-têtes de la section « /* » du fichier _headers.
function lireEnTetes() {
  const enTetes = {};
  const lignes = fs
    .readFileSync(path.join(racine, "_headers"), "utf8")
    .split("\n");
  let dansSection = false;
  for (const ligne of lignes) {
    if (ligne.startsWith("#") || !ligne.trim()) continue;
    if (!/^\s/.test(ligne)) {
      dansSection = ligne.trim() === "/*";
      continue;
    }
    const i = ligne.indexOf(":");
    if (dansSection && i > 0)
      enTetes[ligne.slice(0, i).trim()] = ligne.slice(i + 1).trim();
  }
  return enTetes;
}

// Comme Cloudflare, on ne sert que les fichiers du site : ceux exclus par
// .assetsignore (tests, documentation, .git…) et _headers restent privés.
const motifs = [
  "_headers",
  ...fs
    .readFileSync(path.join(racine, ".assetsignore"), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#")),
];
const estPrive = (relatif) =>
  motifs.some((m) => relatif === m || relatif.startsWith(`${m}/`));

http
  .createServer((req, res) => {
    let chemin;
    try {
      chemin = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      // Adresse malformée (ex. « %E0%A4%A ») : on répond sans planter.
      res.writeHead(400).end("Adresse invalide");
      return;
    }
    if (chemin.endsWith("/")) chemin += "index.html";
    const fichier = path.join(racine, chemin);
    if (
      !fichier.startsWith(racine + path.sep) ||
      estPrive(path.relative(racine, fichier).split(path.sep).join("/")) ||
      !fs.existsSync(fichier) ||
      fs.statSync(fichier).isDirectory()
    ) {
      res.writeHead(404).end("Introuvable");
      return;
    }
    res.writeHead(200, {
      ...lireEnTetes(),
      "Content-Type":
        types[path.extname(fichier)] || "application/octet-stream",
    });
    fs.createReadStream(fichier).pipe(res);
  })
  .listen(port, "127.0.0.1", () =>
    console.log(`Quizorama sur http://127.0.0.1:${port}`),
  );
