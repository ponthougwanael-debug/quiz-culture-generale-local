# Quizorama — quiz de culture générale en local

Une première version fonctionnelle d’un site de quiz en français, sans comptes ni serveur. L’application fonctionne dans le navigateur.

## Lancer le site

Ouvrez `index.html` dans un navigateur moderne. Aucune installation ni compilation n’est nécessaire. Les liens vers Wikipédia nécessitent une connexion Internet ; les fonctionnalités principales restent locales.

## Organisation des fichiers

- `index.html` : structure de la page.
- `data.js` : thèmes et quiz préconçus. C’est ici qu’on ajoute ou modifie des questions. La liste des thèmes (nom, icône, couleur) n’est écrite qu’ici : les cartes de l’accueil, le filtre et le formulaire de création s’en servent.
- `app.js` : logique de l’application (affichage, déroulement des quiz, « Mes quiz »).
- `styles.css` : mise en forme.
- `theme.js` : choix du style (clair, sombre…), appliqué avant le premier affichage.
- `_headers` : en-têtes de sécurité pour l’hébergement.
- `wrangler.jsonc` et `.assetsignore` : configuration de la mise en ligne sur Cloudflare (voir « Mise en ligne »).
- `favicon.svg` et `apple-touch-icon.png` : icône du site (onglet du navigateur et écran d’accueil des téléphones), reprenant le « Q » du logo.
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png` et `icon-maskable-512.png` : description de l’application installable (nom, couleurs, icônes).
- `sw.js` : service worker qui garde une copie du site sur l’appareil pour qu’il fonctionne sans connexion. Si un fichier du site est ajouté ou renommé, mettre à jour sa liste `FILES` (un test vérifie que chaque fichier listé existe).
- `apercu-partage.png` : image affichée quand le lien du site est partagé (messageries, réseaux sociaux), au format 1200 × 630.
- `fonts/` : polices DM Sans et Space Grotesk, hébergées avec le site (licence SIL Open Font License, fichiers de licence inclus).
- `tests/` : tests automatiques (voir « Tests » ci-dessous).
- `CHANGELOG.md` : historique détaillé des modifications.

`data.js` doit être chargé avant `app.js` dans `index.html`.

Le code est mis en forme avec [Prettier](https://prettier.io/) : `npm run format`.

## Tests

Le site lui-même n’a besoin d’aucune installation. Les tests, eux, demandent [Node.js](https://nodejs.org/) (version 22 conseillée) :

```sh
npm install                         # une seule fois
npx playwright install chromium     # une seule fois : télécharge le navigateur de test
npm test                            # lance tous les tests
```

Les tests ouvrent le site dans Chromium, servi par `tests/serveur.js`, qui applique les en-têtes de `_headers` comme le ferait l’hébergeur. Ils vérifient notamment les données des quiz, le déroulement d’une partie, les scores, la navigation, « Mes quiz », le partage, le fonctionnement hors connexion, l’accessibilité et l’absence de blocage par la politique de sécurité. `tests/fonctions.spec.js` teste en plus directement les fonctions de calcul de `app.js` (validation, encodage des liens, tirage au hasard…).

`npm run serveur` lance ce même serveur pour essayer le site sur http://127.0.0.1:4173 avec les en-têtes de sécurité.

Sur GitHub, les tests et la vérification de la mise en forme se lancent automatiquement à chaque pull request et à chaque envoi sur `main` (onglet « Actions »). Dependabot (`.github/dependabot.yml`) propose chaque semaine les mises à jour des outils de test et des actions GitHub.

## Fonctionnalités

- 18 quiz préconçus de 10 questions (180 questions), trois par thème (un facile, un moyen, un difficile) : culture générale, histoire, sciences, géographie, arts et culture, sport.
- Questions à choix multiples, explications, progression et résultat final.
- « Questions au hasard » : 10 questions tirées de tous les thèmes, différentes à chaque partie, avec un choix de niveau facultatif.
- Mode chrono facultatif : 20 secondes par question ; une question sans réponse à temps compte comme une erreur.
- « Revoir mes erreurs » : les questions ratées (ou sans réponse à temps) sont gardées sur l’appareil et reviennent, par 10 au plus, jusqu’à ce qu’on trouve la bonne réponse, dans n’importe quel quiz.
- Ordre des réponses mélangé à chaque partie.
- Jouable au clavier : touches 1 à 4 ou A à D pour répondre, Entrée pour continuer.
- Respecte le réglage « réduire les animations » de l’appareil ; plusieurs onglets ouverts restent à jour l’un de l’autre.
- Meilleur score de chaque quiz enregistré sur l’appareil et affiché sur les cartes.
- Liens de recherche Wikipédia pour approfondir les réponses.
- Section « Mes quiz » : création de quiz personnels, qui restent dans le stockage du navigateur et ne sont pas publiés sur Internet.
- Quiz personnels de 1 à 20 questions, avec explication facultative, modifiables et supprimables à tout moment.
- Recherche instantanée de quiz locaux par titre ou thème, avec filtre par thème.
- Partage d’un quiz créé par un simple lien : la personne qui l’ouvre peut y jouer tout de suite, puis l’ajouter à ses quiz. Le quiz est contenu dans le lien lui-même : aucun serveur ne le reçoit ni ne le stocke.
- Export des quiz créés dans un fichier, et import de ce fichier dans un autre navigateur ou sur un autre appareil.
- Mise en page adaptée aux mobiles.
- Installable comme une application (« Ajouter à l’écran d’accueil » sur téléphone, icône d’installation dans la barre d’adresse sur ordinateur) et utilisable sans connexion après une première visite.

Les quiz créés sont enregistrés via `localStorage` sur l’appareil et dans le navigateur courant. Effacer les données du navigateur peut les supprimer : pensez à les exporter (« Exporter mes quiz ») pour en garder une copie. Les meilleurs scores et les questions à revoir sont aussi enregistrés dans `localStorage`. Aucun compte ni partage en ligne n’est inclus.

## Mise en ligne

Le site est hébergé sur Cloudflare (Workers, fichiers statiques) : https://quiz-culture-generale-local.com

- Le nom de domaine `quiz-culture-generale-local.com` est acheté chez Cloudflare et relié au Worker comme **Custom Domain** (onglet « Domains » du Worker), et non comme « Route » : seul un Custom Domain crée l’enregistrement DNS et le certificat HTTPS.
- L’ancienne adresse https://quiz-culture-generale-local.quizorama.workers.dev reste active et sert le même site.

- Chaque fusion sur `main` remet le site à jour automatiquement (onglet « Déploiements » du tableau de bord Cloudflare).
- `wrangler.jsonc` indique à Cloudflare de servir les fichiers du dépôt tels quels, sans compilation.
- `.assetsignore` liste ce qui ne doit **pas** être mis en ligne : tests, documentation, configuration des outils. Seuls `index.html`, `app.js`, `data.js`, `theme.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, les icônes, l’image d’aperçu et `fonts/` sont publiés ; `_headers` est lu par Cloudflare pour appliquer les en-têtes de sécurité.
- **Si l’adresse du site change** (nouveau sous-domaine ou nom de domaine), mettre à jour l’adresse complète dans les balises d’aperçu en tête de `index.html` (`canonical`, `og:url`, `og:image`) et dans ce README ; un test vérifie que ces adresses concordent : les messageries exigent une adresse complète pour afficher l’image.
- Un nouveau fichier ajouté au dépôt doit être soit un fichier du site, soit listé dans `.assetsignore` : un test (`tests/hebergement.spec.js`) le vérifie.

## Sécurité et limites

Le projet est une application statique exécutée dans le navigateur : il n’y a ni serveur ni authentification. Les données de `localStorage` peuvent être modifiées par l’utilisateur et ne doivent pas être considérées comme fiables. Les protections côté client réduisent certains risques, mais ne remplacent pas une validation côté serveur pour une future version en ligne avec comptes ou partage de quiz.

Le fichier `_headers` définit les en-têtes de sécurité que Cloudflare applique à toutes les réponses du site : politique de sécurité du contenu (CSP), isolation des fenêtres (`Cross-Origin-Opener-Policy`), fonctions du navigateur désactivées (caméra, micro, paiement…) et protection contre l’intégration du site dans un autre. `tests/securite.spec.js` vérifie ces en-têtes et rejoue les attaques de l’audit de sécurité (contenus piégés dans les quiz et les liens de partage). Il doit être nommé exactement `_headers` (sans extension) et l’hébergeur doit prendre en charge ce format. Ces en-têtes ne s’appliquent pas à une ouverture directe de `index.html` depuis le disque. Avant déploiement, vérifier la configuration effective de l’hébergeur. La politique CSP interdit les styles en ligne (attributs `style="…"` dans le HTML) : les styles vont dans `styles.css`, et les rares valeurs calculées (largeur de la barre de progression, couleur des thèmes) sont posées en JavaScript via `element.style`, ce que la politique autorise.

## Historique des modifications

Le détail de chaque modification, daté, se trouve dans [`CHANGELOG.md`](CHANGELOG.md).
