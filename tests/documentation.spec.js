// Historique des modifications : un fichier à part, dans un format constant.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

const lire = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("l'historique est dans CHANGELOG.md, du plus récent au plus ancien", () => {
  const titres = lire("CHANGELOG.md")
    .split("\n")
    .filter((l) => l.startsWith("### "));
  expect(titres.length).toBeGreaterThanOrEqual(20);
  for (const t of titres)
    expect(t).toMatch(/^### \d{4}-\d{2}-\d{2} à \d{2}:\d{2} — \S/);
  const dates = titres.map((t) => t.slice(4, 22));
  expect(dates).toEqual([...dates].sort().reverse());
  // Le README renvoie vers l'historique sans le recopier.
  const readme = lire("README.md");
  expect(readme).toContain("CHANGELOG.md");
  expect(readme).not.toMatch(/^### \d{4}-/m);
});
