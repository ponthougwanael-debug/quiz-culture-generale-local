// Configuration des tests automatiques (npm test).
const { defineConfig, devices } = require("@playwright/test");

const port = 4173;

module.exports = defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "off",
    // Le service worker (site hors connexion) est testé à part, dans
    // tests/hors-ligne.spec.js : ailleurs, chaque test part du réseau.
    serviceWorkers: "block",
  },
  projects: [
    {
      name: "ordinateur",
      use: { ...devices["Desktop Chrome"] },
      // Les parcours au toucher n'ont de sens que sur téléphone.
      testIgnore: /mobile\.spec\.js/,
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      // Sur mobile : affichage, sécurité et parcours complets au toucher.
      testMatch: /(affichage|mobile)\.spec\.js/,
    },
  ],
  webServer: {
    command: `node tests/serveur.js ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
