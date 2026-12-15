# Consignes pour Claude

## Historique des modifications (obligatoire)

À chaque modification du projet, ajouter une entrée **en tête** du fichier `CHANGELOG.md` (juste après le paragraphe d’introduction), dans le même commit que la modification :

- titre au format `### AAAA-MM-JJ à HH:MM — Titre court`, avec l’heure de Paris (`TZ=Europe/Paris date '+%Y-%m-%d à %H:%M'`) ;
- une liste à puces des changements, rédigée en français, compréhensible sans lire le code ;
- mentionner les corrections de bugs et ce qui a été vérifié lorsque c’est utile.

## Autres conventions

- Site statique sans dépendance : `index.html`, `data.js` (thèmes et questions), `app.js` (logique), `styles.css`.
- Mettre le code en forme avec Prettier (`npm run format`).
- Lancer les tests avant chaque commit (`npm test`) et ajouter un test dans `tests/` pour toute nouvelle fonctionnalité ou tout bug corrigé.
- Aucune ressource externe (polices, scripts, styles) : la politique de sécurité de `_headers` l’interdit et le site se veut « 100 % local ».
- Tout texte saisi par l’utilisateur passe par `esc()` avant d’être inséré dans du HTML.
