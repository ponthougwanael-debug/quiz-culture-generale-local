// Logique du service worker (sw.js), exécutée dans Node avec un réseau,
// un cache et une horloge simulés : on peut ainsi rendre le réseau lent
// ou coupé à volonté, sans attendre réellement.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const code = fs.readFileSync(path.resolve(__dirname, "..", "sw.js"), "utf8");

// Charge sw.js. `reseau` remplace fetch ; `copie` est la réponse en cache.
function chargerServiceWorker({ reseau, copie = null }) {
  const enregistrees = [];
  const minuteries = [];
  const contexte = {
    self: { addEventListener() {} },
    location: { origin: "https://exemple.test" },
    fetch: reseau,
    Response,
    Promise,
    caches: {
      match: async () => copie,
      open: async () => ({
        put: async (cle, reponse) => enregistrees.push(await reponse.text()),
      }),
    },
    setTimeout: (fn, _ms, ...args) => minuteries.push(() => fn(...args)),
    clearTimeout() {},
  };
  vm.runInNewContext(code, contexte);
  return {
    // Fait comme si le délai d'attente du réseau était écoulé.
    tempsEcoule: () => minuteries.splice(0).forEach((fn) => fn()),
    enregistrees,
    networkFirst: (attentes = []) =>
      contexte.networkFirst("requete", "./", (p) => attentes.push(p)),
  };
}

test("en ligne, la réponse du réseau est servie et copiée", async () => {
  const sw = chargerServiceWorker({
    reseau: async () => new Response("en ligne"),
    copie: new Response("ancienne copie"),
  });
  const attentes = [];
  const reponse = await sw.networkFirst(attentes);
  expect(await reponse.text()).toBe("en ligne");
  await Promise.all(attentes);
  expect(sw.enregistrees).toEqual(["en ligne"]);
});

test("hors ligne, la copie locale est servie", async () => {
  const sw = chargerServiceWorker({
    reseau: async () => {
      throw new TypeError("hors ligne");
    },
    copie: new Response("copie"),
  });
  expect(await (await sw.networkFirst()).text()).toBe("copie");
});

test("sur un réseau lent, la copie locale est servie sans attendre", async () => {
  let repondre;
  const sw = chargerServiceWorker({
    reseau: () => new Promise((r) => (repondre = r)),
    copie: new Response("copie"),
  });
  const attentes = [];
  const enCours = sw.networkFirst(attentes);
  sw.tempsEcoule();
  expect(await (await enCours).text()).toBe("copie");
  // La réponse tardive du réseau met quand même la copie à jour.
  repondre(new Response("nouvelle version"));
  await Promise.all(attentes);
  expect(sw.enregistrees).toEqual(["nouvelle version"]);
});

test("sur un réseau lent sans copie locale, on attend le réseau", async () => {
  let repondre;
  const sw = chargerServiceWorker({
    reseau: () => new Promise((r) => (repondre = r)),
  });
  const enCours = sw.networkFirst();
  sw.tempsEcoule();
  repondre(new Response("enfin"));
  expect(await (await enCours).text()).toBe("enfin");
});

test("une erreur du serveur n'écrase pas la copie locale", async () => {
  const sw = chargerServiceWorker({
    reseau: async () => new Response("erreur", { status: 500 }),
  });
  const attentes = [];
  expect((await sw.networkFirst(attentes)).status).toBe(500);
  await Promise.all(attentes);
  expect(sw.enregistrees).toEqual([]);
});
