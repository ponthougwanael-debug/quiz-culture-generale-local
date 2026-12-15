# Quizorama — quiz de culture générale en local

Une première version fonctionnelle d’un site de quiz en français, sans comptes ni serveur. L’application fonctionne dans le navigateur.

## Lancer le site

Ouvrez `index.html` dans un navigateur moderne. Aucune installation ni compilation n’est nécessaire. Les liens vers Wikipédia nécessitent une connexion Internet ; les fonctionnalités principales restent locales.

## Organisation des fichiers

- `index.html` : structure de la page.
- `data.js` : thèmes et quiz préconçus. C’est ici qu’on ajoute ou modifie des questions.
- `app.js` : logique de l’application (affichage, déroulement des quiz, quiz communautaires).
- `styles.css` : mise en forme.
- `_headers` : en-têtes de sécurité pour l’hébergement.
- `fonts/` : polices DM Sans et Space Grotesk, hébergées avec le site (licence SIL Open Font License, fichiers de licence inclus).
- `tests/` : tests automatiques (voir « Tests » ci-dessous).

`data.js` doit être chargé avant `app.js` dans `index.html`.

Le code est mis en forme avec [Prettier](https://prettier.io/) : `npm run format`.

## Tests

Le site lui-même n’a besoin d’aucune installation. Les tests, eux, demandent [Node.js](https://nodejs.org/) (version 22 conseillée) :

```sh
npm install                         # une seule fois
npx playwright install chromium     # une seule fois : télécharge le navigateur de test
npm test                            # lance tous les tests
```

Les tests ouvrent le site dans Chromium, servi par `tests/serveur.js`, qui applique les en-têtes de `_headers` comme le ferait l’hébergeur. Ils vérifient notamment les données des quiz, le déroulement d’une partie, les scores, la navigation, les quiz communautaires et l’absence de blocage par la politique de sécurité.

`npm run serveur` lance ce même serveur pour essayer le site sur http://127.0.0.1:4173 avec les en-têtes de sécurité.

Sur GitHub, les tests et la vérification de la mise en forme se lancent automatiquement à chaque pull request et à chaque envoi sur `main` (onglet « Actions »).

## Fonctionnalités

- 12 quiz préconçus de 10 questions (120 questions), deux par thème : culture générale, histoire, sciences, géographie, arts et culture, sport.
- Questions à choix multiples, explications, progression et résultat final.
- Ordre des réponses mélangé à chaque partie.
- Meilleur score de chaque quiz enregistré sur l’appareil et affiché sur les cartes.
- Liens de recherche Wikipédia pour approfondir les réponses.
- Création de quiz « communautaires » locaux : ils restent dans le stockage du navigateur et ne sont pas publiés sur Internet.
- Quiz communautaires de 1 à 20 questions, avec explication facultative, modifiables et supprimables à tout moment.
- Recherche instantanée de quiz locaux par titre ou thème, avec filtre par thème.
- Mise en page adaptée aux mobiles.

Les quiz créés sont enregistrés via `localStorage` sur l’appareil et dans le navigateur courant. Effacer les données du navigateur peut les supprimer. Les meilleurs scores sont aussi enregistrés dans `localStorage`. Aucun compte ni partage en ligne n’est inclus.

## Sécurité et limites

Le projet est une application statique exécutée dans le navigateur : il n’y a ni serveur ni authentification. Les données de `localStorage` peuvent être modifiées par l’utilisateur et ne doivent pas être considérées comme fiables. Les protections côté client réduisent certains risques, mais ne remplacent pas une validation côté serveur pour une future version en ligne avec comptes ou partage de quiz.

Le fichier `_headers` peut configurer des en-têtes de sécurité chez certains hébergeurs statiques, notamment Cloudflare Pages. Il doit être nommé exactement `_headers` (sans extension) et l’hébergeur doit prendre en charge ce format. Ces en-têtes ne s’appliquent pas à une ouverture directe de `index.html` depuis le disque. Avant déploiement, vérifier la configuration effective de l’hébergeur et tester la politique CSP, notamment si des styles en ligne sont utilisés.

## Historique des modifications

Chaque modification du projet ajoute une entrée en tête de cette liste, avec la date et l’heure (heure de Paris) et le détail des changements. Les heures des entrées plus anciennes que « Horodatage de l’historique » ont été reprises de l’historique git (heure du commit).

### 2026-12-15 à 15:25 — Polices locales et tests automatiques

- Correction : les polices étaient chargées depuis Google Fonts, ce que la politique de sécurité de `_headers` interdit. Une fois le site en ligne, elles étaient bloquées et le site s’affichait avec la police par défaut. Elles sont désormais hébergées avec le site, dans `fonts/`.
- Le site ne contacte plus aucun service externe à l’ouverture, conformément au badge « 100 % local » (seuls les liens Wikipédia, sur clic, mènent à l’extérieur).
- Ajout de 26 tests automatiques dans `tests/`, lancés avec `npm test`, sur ordinateur et sur mobile.
- Ajout d’un serveur de test qui applique les en-têtes de `_headers`, pour vérifier le site dans les mêmes conditions qu’en ligne.
- Ajout d’une vérification automatique sur GitHub (tests et mise en forme) à chaque pull request.

### 2026-12-15 à 14:43 — Horodatage de l’historique

- Ajout de l’heure à chaque entrée de cet historique, reprise de l’historique git pour les entrées existantes.
- Les entrées ne sont plus numérotées « Étape N », pour éviter de confondre plusieurs séries d’étapes.
- Ajout des deux entrées manquantes du 6 décembre (première version et liens Wikipédia), reconstituées d’après l’historique git.
- Ajout d’un fichier `CLAUDE.md` qui demande à Claude de compléter cet historique à chaque modification.

### 2026-12-15 à 14:39 — Quiz communautaires complets

- Création de quiz de plusieurs questions (jusqu’à 20), avec ajout et retrait de questions dans le formulaire.
- Explication facultative pour chaque question ; à défaut, la bonne réponse est rappelée.
- Bouton « Modifier » sur chaque quiz créé : formulaire prérempli, ajout de questions possible plus tard.
- Bouton « Supprimer », avec demande de confirmation ; le meilleur score associé est aussi effacé.
- Le meilleur score est conservé si seuls le titre ou le thème changent, et effacé si les questions changent.
- Correction : les messages d’erreur du formulaire s’affichaient derrière la fenêtre de création ; ils apparaissent désormais dans le formulaire, avec le numéro de la question concernée.

### 2026-12-15 à 14:33 — Enrichissement du contenu

- Passage de 20 à 120 questions : chaque quiz compte désormais 10 questions.
- Un second quiz pour chaque thème, et nouveau thème « Culture générale » avec deux quiz.
- Choix du quiz au sein d’un thème, utilisable au clavier ; la carte du thème indique le nombre de quiz et combien ont été joués.
- Grille des thèmes réorganisée pour six thèmes (3 colonnes sur ordinateur, 2 sur mobile).

### 2026-12-15 à 14:24 — Scores, mélange des réponses et corrections

- Meilleur score de chaque quiz enregistré dans le navigateur, affiché sur les cartes et sur l’écran de résultat (avec mention « Nouveau record ! »).
- Ordre des réponses mélangé à chaque partie : la bonne réponse n’est plus devinable par sa position.
- Navigation : le logo et le menu fonctionnent pendant une partie, et le bouton « Précédent » du navigateur ramène à l’accueil au lieu de quitter le site.
- Création de quiz : les réponses en double, ou identiques à la bonne réponse, sont retirées.
- Liens Wikipédia de fin de partie orientés vers le sujet de chaque question (champ `wiki` dans `data.js`) plutôt que vers la réponse seule.
- Les données du navigateur abîmées ou modifiées à la main sont ignorées au lieu de faire planter la section Communauté.

### 2026-12-15 à 14:21 — Code lisible et données séparées

- Mise en forme lisible de `app.js`, `styles.css` et `index.html` (auparavant compressés sur quelques lignes).
- Déplacement des thèmes et des questions dans un nouveau fichier `data.js`.
- Aucun changement de comportement ni d’apparence : vérifié par comparaison de captures d’écran avant et après, sur ordinateur et sur mobile.

### 2026-12-06 à 02:26 — Recherche et filtres des quiz locaux

- Ajout d’un champ de recherche instantanée pour trouver les quiz créés localement par titre ou thème.
- Ajout d’un filtre pour afficher tous les thèmes ou uniquement un thème choisi.
- Affichage du nombre de résultats et d’un message clair en cas de recherche sans résultat.
- Recherche et filtrage exécutés dans le navigateur ; aucun compte, serveur ou transmission de données ajoutés.

### 2026-12-06 à 02:21 — Documentation et sécurité

- Ajout de cette section pour consigner les changements importants du projet.
- Clarification des limites de sécurité d’une application sans serveur et du stockage local.
- Documentation de l’usage des en-têtes de sécurité et de leurs limites selon l’hébergeur.
- Précision que les recherches Wikipédia nécessitent une connexion Internet.

### 2026-12-06 à 02:16 — Renforcement côté navigateur

- Remplacement des insertions HTML dynamiques pour réduire le risque d’injection XSS.
- Contrôles et limites pour les quiz stockés localement, avec gestion des erreurs de stockage.
- Liens Wikipédia configurés sur une adresse HTTPS fixe, avec paramètres encodés et attributs `noopener noreferrer`.
- Ajout d’en-têtes de sécurité pour les hébergeurs statiques compatibles.

### 2026-12-06 à 02:10 — Liens Wikipédia

- Ajout, sur l’écran de résultat, de liens de recherche Wikipédia pour approfondir les réponses.

### 2026-12-06 à 02:07 — Première version

- Création du site : quiz préconçus par thème, questions à choix multiples avec explications, score final.
- Création de quiz « communautaires » enregistrés dans le navigateur.
