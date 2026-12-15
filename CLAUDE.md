# Consignes pour Claude

## Historique des modifications (obligatoire)

À chaque modification du projet, ajouter une entrée **en tête** de la section « Historique des modifications » du `README.md`, dans le même commit que la modification :

- titre au format `### AAAA-MM-JJ à HH:MM — Titre court`, avec l’heure de Paris (`TZ=Europe/Paris date '+%Y-%m-%d à %H:%M'`) ;
- une liste à puces des changements, rédigée en français, compréhensible sans lire le code ;
- mentionner les corrections de bugs et ce qui a été vérifié lorsque c’est utile.

## Autres conventions

- Site statique sans dépendance : `index.html`, `data.js` (thèmes et questions), `app.js` (logique), `styles.css`.
- Mettre le code en forme avec Prettier (`npx prettier --write .`).
- Tout texte saisi par l’utilisateur passe par `esc()` avant d’être inséré dans du HTML.
