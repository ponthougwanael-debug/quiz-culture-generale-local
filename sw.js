// Service worker de Quizorama : garde une copie du site sur l'appareil
// pour qu'il fonctionne aussi sans connexion.
// Stratégie « réseau d'abord » : en ligne, on sert toujours la dernière
// version publiée (et la copie locale est mise à jour au passage) ;
// hors ligne, on sert la copie locale. Sur un réseau très lent (métro, wifi
// saturé), on n'attend pas plus de NETWORK_TIMEOUT : la copie locale est
// servie, et la réponse du réseau, si elle arrive, met la copie à jour.

// Changer ce nom efface les anciennes copies (utile si la liste change).
const CACHE = "quizorama-v2";
const NETWORK_TIMEOUT = 3000; // millisecondes
// Fichiers copiés dès la première visite. La page d'accueil est enregistrée
// sous « ./ » : c'est l'adresse qu'utilise l'hébergeur pour index.html.
const FILES = [
  "./",
  "app.js",
  "data.js",
  "styles.css",
  "theme.js",
  "favicon.svg",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
  "fonts/dm-sans.woff2",
  "fonts/space-grotesk.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Seulement les fichiers du site (pas Wikipédia ni les autres sites).
  if (
    request.method !== "GET" ||
    new URL(request.url).origin !== location.origin
  )
    return;
  // Toute page du site (avec ou sans « ?… ») est la page d'accueil.
  const key = request.mode === "navigate" ? "./" : request;
  event.respondWith(networkFirst(request, key, (p) => event.waitUntil(p)));
});

// Renvoie la réponse du réseau, ou la copie locale si le réseau échoue ou
// tarde. `waitUntil` garde le service worker actif pendant la mise à jour
// de la copie.
async function networkFirst(request, key, waitUntil) {
  let saving = Promise.resolve();
  const network = fetch(request).then((response) => {
    if (response.ok && !response.redirected) {
      const copy = response.clone();
      saving = caches.open(CACHE).then((c) => c.put(key, copy));
    }
    return response;
  });
  waitUntil(network.then(() => saving).catch(() => {}));
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(resolve, NETWORK_TIMEOUT, "lent");
  });
  try {
    const first = await Promise.race([network, slow]);
    if (first !== "lent") return first;
    // Réseau lent : la copie locale si on l'a, sinon on continue d'attendre.
    return (await caches.match(key)) || (await network);
  } catch {
    return (await caches.match(key)) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}
