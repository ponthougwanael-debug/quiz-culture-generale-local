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

`data.js` doit être chargé avant `app.js` dans `index.html`.

Le code est mis en forme avec [Prettier](https://prettier.io/) : `npx prettier --write .`

## Fonctionnalités

- Quiz préconçus sur l’histoire, les sciences, la géographie, les arts et la culture, et le sport.
- Questions à choix multiples, explications, progression et résultat final.
- Liens de recherche Wikipédia pour approfondir les réponses.
- Création de quiz « communautaires » locaux : ils restent dans le stockage du navigateur et ne sont pas publiés sur Internet.
- Recherche instantanée de quiz locaux par titre ou thème, avec filtre par thème.
- Mise en page adaptée aux mobiles.

Les quiz créés sont enregistrés via `localStorage` sur l’appareil et dans le navigateur courant. Effacer les données du navigateur peut les supprimer. Aucun compte, suivi de score persistant ni partage en ligne n’est inclus.

## Sécurité et limites

Le projet est une application statique exécutée dans le navigateur : il n’y a ni serveur ni authentification. Les données de `localStorage` peuvent être modifiées par l’utilisateur et ne doivent pas être considérées comme fiables. Les protections côté client réduisent certains risques, mais ne remplacent pas une validation côté serveur pour une future version en ligne avec comptes ou partage de quiz.

Le fichier `_headers` peut configurer des en-têtes de sécurité chez certains hébergeurs statiques, notamment Cloudflare Pages. Il doit être nommé exactement `_headers` (sans extension) et l’hébergeur doit prendre en charge ce format. Ces en-têtes ne s’appliquent pas à une ouverture directe de `index.html` depuis le disque. Avant déploiement, vérifier la configuration effective de l’hébergeur et tester la politique CSP, notamment si des styles en ligne sont utilisés.

## Historique des modifications

### 2026-12-15 — Code lisible et données séparées

- Mise en forme lisible de `app.js`, `styles.css` et `index.html` (auparavant compressés sur quelques lignes).
- Déplacement des thèmes et des questions dans un nouveau fichier `data.js`.
- Aucun changement de comportement ni d’apparence : vérifié par comparaison de captures d’écran avant et après, sur ordinateur et sur mobile.

### 2026-12-06 — Étape 1 : recherche et filtres des quiz locaux

- Ajout d’un champ de recherche instantanée pour trouver les quiz créés localement par titre ou thème.
- Ajout d’un filtre pour afficher tous les thèmes ou uniquement un thème choisi.
- Affichage du nombre de résultats et d’un message clair en cas de recherche sans résultat.
- Recherche et filtrage exécutés dans le navigateur ; aucun compte, serveur ou transmission de données ajoutés.

### 2026-12-06 — Documentation et sécurité

- Ajout de cette section pour consigner les changements importants du projet.
- Clarification des limites de sécurité d’une application sans serveur et du stockage local.
- Documentation de l’usage des en-têtes de sécurité et de leurs limites selon l’hébergeur.
- Précision que les recherches Wikipédia nécessitent une connexion Internet.

### 2026-12-06 — Renforcement côté navigateur

- Remplacement des insertions HTML dynamiques pour réduire le risque d’injection XSS.
- Contrôles et limites pour les quiz stockés localement, avec gestion des erreurs de stockage.
- Liens Wikipédia configurés sur une adresse HTTPS fixe, avec paramètres encodés et attributs `noopener noreferrer`.
- Ajout d’en-têtes de sécurité pour les hébergeurs statiques compatibles.
