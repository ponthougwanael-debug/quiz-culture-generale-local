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
    { name: "ordinateur", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      // Sur mobile, on vérifie seulement l'affichage et la sécurité.
      testMatch: /affichage\.spec\.js/,
    },
  ],
  webServer: {
    command: `node tests/serveur.js ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
