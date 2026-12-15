# Quizorama — quiz de culture générale en local

Une première version fonctionnelle d’un site de quiz en français, sans comptes ni serveur. L’application fonctionne dans le navigateur.

## Lancer le site

Ouvrez `index.html` dans un navigateur moderne. Aucune installation ni compilation n’est nécessaire. Les liens vers Wikipédia nécessitent une connexion Internet ; les fonctionnalités principales restent locales.

## Organisation des fichiers

- `index.html` : structure de la page.
- `data.js` : thèmes et quiz préconçus. C’est ici qu’on ajoute ou modifie des questions. La liste des thèmes (nom, icône, couleur) n’est écrite qu’ici : les cartes de l’accueil, le filtre et le formulaire de création s’en servent.
- `app.js` : logique de l’application (affichage, déroulement des quiz, « Mes quiz »).
- `styles.css` : mise en forme.
- `_headers` : en-têtes de sécurité pour l’hébergement.
- `wrangler.jsonc` et `.assetsignore` : configuration de la mise en ligne sur Cloudflare (voir « Mise en ligne »).
- `favicon.svg` et `apple-touch-icon.png` : icône du site (onglet du navigateur et écran d’accueil des téléphones), reprenant le « Q » du logo.
- `apercu-partage.png` : image affichée quand le lien du site est partagé (messageries, réseaux sociaux), au format 1200 × 630.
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

Les tests ouvrent le site dans Chromium, servi par `tests/serveur.js`, qui applique les en-têtes de `_headers` comme le ferait l’hébergeur. Ils vérifient notamment les données des quiz, le déroulement d’une partie, les scores, la navigation, « Mes quiz », le partage et l’absence de blocage par la politique de sécurité.

`npm run serveur` lance ce même serveur pour essayer le site sur http://127.0.0.1:4173 avec les en-têtes de sécurité.

Sur GitHub, les tests et la vérification de la mise en forme se lancent automatiquement à chaque pull request et à chaque envoi sur `main` (onglet « Actions »).

## Fonctionnalités

- 12 quiz préconçus de 10 questions (120 questions), deux par thème : culture générale, histoire, sciences, géographie, arts et culture, sport.
- Questions à choix multiples, explications, progression et résultat final.
- Ordre des réponses mélangé à chaque partie.
- Meilleur score de chaque quiz enregistré sur l’appareil et affiché sur les cartes.
- Liens de recherche Wikipédia pour approfondir les réponses.
- Section « Mes quiz » : création de quiz personnels, qui restent dans le stockage du navigateur et ne sont pas publiés sur Internet.
- Quiz personnels de 1 à 20 questions, avec explication facultative, modifiables et supprimables à tout moment.
- Recherche instantanée de quiz locaux par titre ou thème, avec filtre par thème.
- Partage d’un quiz créé par un simple lien : la personne qui l’ouvre peut y jouer tout de suite, puis l’ajouter à ses quiz. Le quiz est contenu dans le lien lui-même : aucun serveur ne le reçoit ni ne le stocke.
- Export des quiz créés dans un fichier, et import de ce fichier dans un autre navigateur ou sur un autre appareil.
- Mise en page adaptée aux mobiles.

Les quiz créés sont enregistrés via `localStorage` sur l’appareil et dans le navigateur courant. Effacer les données du navigateur peut les supprimer : pensez à les exporter (« Exporter mes quiz ») pour en garder une copie. Les meilleurs scores sont aussi enregistrés dans `localStorage`. Aucun compte ni partage en ligne n’est inclus.

## Mise en ligne

Le site est hébergé sur Cloudflare (Workers, fichiers statiques) : https://quiz-culture-generale-local.ponthou-gwanael.workers.dev

- Chaque fusion sur `main` remet le site à jour automatiquement (onglet « Déploiements » du tableau de bord Cloudflare).
- `wrangler.jsonc` indique à Cloudflare de servir les fichiers du dépôt tels quels, sans compilation.
- `.assetsignore` liste ce qui ne doit **pas** être mis en ligne : tests, documentation, configuration des outils. Seuls `index.html`, `app.js`, `data.js`, `styles.css`, les icônes, l’image d’aperçu et `fonts/` sont publiés ; `_headers` est lu par Cloudflare pour appliquer les en-têtes de sécurité.
- **Si l’adresse du site change** (nouveau sous-domaine ou nom de domaine), mettre à jour l’adresse complète dans les balises d’aperçu en tête de `index.html` (`canonical`, `og:url`, `og:image`) : les messageries exigent une adresse complète pour afficher l’image.
- Un nouveau fichier ajouté au dépôt doit être soit un fichier du site, soit listé dans `.assetsignore` : un test (`tests/hebergement.spec.js`) le vérifie.

## Sécurité et limites

Le projet est une application statique exécutée dans le navigateur : il n’y a ni serveur ni authentification. Les données de `localStorage` peuvent être modifiées par l’utilisateur et ne doivent pas être considérées comme fiables. Les protections côté client réduisent certains risques, mais ne remplacent pas une validation côté serveur pour une future version en ligne avec comptes ou partage de quiz.

Le fichier `_headers` peut configurer des en-têtes de sécurité chez certains hébergeurs statiques, notamment Cloudflare Pages. Il doit être nommé exactement `_headers` (sans extension) et l’hébergeur doit prendre en charge ce format. Ces en-têtes ne s’appliquent pas à une ouverture directe de `index.html` depuis le disque. Avant déploiement, vérifier la configuration effective de l’hébergeur. La politique CSP interdit les styles en ligne (attributs `style="…"` dans le HTML) : les styles vont dans `styles.css`, et les rares valeurs calculées (largeur de la barre de progression, couleur des thèmes) sont posées en JavaScript via `element.style`, ce que la politique autorise.

## Historique des modifications

Chaque modification du projet ajoute une entrée en tête de cette liste, avec la date et l’heure (heure de Paris) et le détail des changements. Les heures des entrées plus anciennes que « Horodatage de l’historique » ont été reprises de l’historique git (heure du commit).

### 2026-12-15 à 19:02 — « Communauté » devient « Mes quiz »

- La section « Le coin de la communauté » s’appelle désormais « Mes quiz », tout comme le lien du menu. L’ancien nom laissait croire que l’on voyait les quiz des autres visiteurs, alors qu’elle ne contient que les quiz créés sur l’appareil ou reçus par lien.
- Textes ajustés en conséquence : l’accueil invite à « créer vos propres quiz à partager », l’introduction de la section parle des « quiz que vous créez et ceux qu’on vous partage », et le message affiché quand la section est vide rappelle qu’on peut aussi ouvrir un lien reçu.
- L’adresse de la section devient `#mes-quiz` (au lieu de `#communaute`).
- Les quiz déjà enregistrés dans les navigateurs ne sont pas touchés : l’emplacement où ils sont stockés ne change pas.
- Le fichier de tests `tests/communaute.spec.js` est renommé `tests/mes-quiz.spec.js`. Un nouveau test vérifie le nouveau nom et l’absence du mot « communauté » sur la page ; il échoue avec l’ancienne version.

### 2026-12-15 à 18:52 — Partage d’un quiz par lien

- Nouveau bouton « Partager » sur chaque quiz créé. Sur téléphone, il ouvre la fenêtre de partage du système (messageries, SMS…) ; sur ordinateur, il copie le lien, à coller où l’on veut.
- Le quiz est contenu dans le lien lui-même, compressé, après le signe `#` : cette partie de l’adresse n’est jamais envoyée au serveur. Le site reste donc sans serveur ni base de données, et personne d’autre que les destinataires du lien ne voit le quiz.
- En ouvrant le lien, on voit le titre, le thème et le nombre de questions, avec deux boutons : « Jouer » (sans rien enregistrer) et « Ajouter à mes quiz ». Après une partie, le bouton « Ajouter à mes quiz » garde aussi le score obtenu. Un quiz déjà présent n’est pas ajouté deux fois.
- Le quiz est retiré de l’adresse dès l’ouverture : recharger la page ramène à l’accueil. Un lien collé alors que le site est déjà ouvert fonctionne aussi.
- Un lien reçu vient de l’extérieur : il est vérifié exactement comme un fichier importé (mêmes limites que le formulaire), sa taille est plafonnée, et un lien abîmé ou invalide affiche simplement « Ce lien de quiz est invalide ou incomplet. ».
- Les boutons des cartes passent à la ligne si la place manque.
- Vérifié par 5 nouveaux tests (partage puis ouverture dans un navigateur vierge, doublons, lien collé, fenêtre de partage du téléphone, liens abîmés ou piégés) et par des captures d’écran sur ordinateur et sur mobile.

### 2026-12-15 à 18:45 — Description et aperçu de partage

- Ajout d’une description de la page, reprise par les moteurs de recherche : « Quiz de culture générale gratuits en français : histoire, sciences, géographie, arts, sport. Sans compte, et vous pouvez créer vos propres quiz. »
- Ajout d’un aperçu de partage : un lien vers le site collé dans WhatsApp, Discord, un SMS ou un réseau social affiche désormais le titre, la description et une image (`apercu-partage.png`) dans le style du site, avec le slogan et les six thèmes.
- L’image et la page indiquent l’adresse actuelle du site ; la section « Mise en ligne » explique quoi changer si l’adresse change.
- Vérifié par un nouveau test (balises présentes et cohérentes, image servie au bon format et aux bonnes dimensions) et en regardant l’image produite.

### 2026-12-15 à 18:36 — Icône du site et réponses en trop

- Correction : dans le formulaire de création, au-delà de trois « autres réponses », les réponses en trop étaient supprimées sans prévenir. Le formulaire affiche maintenant une erreur sur le champ concerné (« indiquez trois autres réponses au maximum (vous en avez saisi 5) ») et n’enregistre rien. Les doublons, retirés automatiquement, ne comptent pas.
- L’intitulé du champ précise le nombre attendu : « Autres réponses (2 ou 3, séparées par des virgules) ».
- Ajout d’une icône pour le site : le « Q » vert du logo, dans l’onglet du navigateur (`favicon.svg`) et sur l’écran d’accueil des iPhone (`apple-touch-icon.png`). La lettre est dessinée à partir de la police du site, pour s’afficher à l’identique partout. Le navigateur ne cherche plus une icône inexistante à chaque visite.
- Vérifié par 2 nouveaux tests (le premier échoue avec l’ancien code) et par un aperçu de l’icône à plusieurs tailles.

### 2026-12-15 à 18:24 — Prévisualisation des pull requests sur Cloudflare

- Correction : la construction de prévisualisation que Cloudflare lance pour chaque pull request échouait. Sa commande (`wrangler preview`) exige un bloc `previews` dans `wrangler.jsonc`, même vide ; il est ajouté.
- Cause trouvée dans le journal de construction Cloudflare. Vérifié en local que la configuration reste valide pour la mise en ligne (`wrangler deploy` et `wrangler versions upload` en simulation) ; la commande `wrangler preview` elle-même ne peut être essayée que chez Cloudflare.

### 2026-12-15 à 18:08 — Configuration de la mise en ligne

- Ajout de `wrangler.jsonc`, la configuration Cloudflare, désormais enregistrée dans le dépôt au lieu d’être générée automatiquement à chaque déploiement.
- Ajout de `.assetsignore` : les tests, le README, `CLAUDE.md`, `package.json` et la configuration des outils ne sont plus mis en ligne avec le site (ils étaient jusqu’ici publiés et lisibles à côté du site).
- Ajout d’une section « Mise en ligne » dans ce README.
- Vérifié en lançant le site localement avec l’outil de Cloudflare (`wrangler dev`) : les pages du site s’affichent, les en-têtes de sécurité de `_headers` sont bien envoyés, et les fichiers de travail (`tests/`, `README.md`, `node_modules/`, `.git/`…) répondent « introuvable ».
- `.assetsignore` s’exclut lui-même explicitement (Cloudflare ne le publie de toute façon pas) : sans cela, le nouveau test échouait sur GitHub.
- 2 nouveaux tests : tout fichier du dépôt qui n’appartient pas au site doit être exclu de la mise en ligne, et la configuration Cloudflare doit rester celle d’un site statique.

### 2026-12-15 à 16:18 — Export et import des quiz

- Nouveau lien « Exporter mes quiz » dans le coin de la communauté : il télécharge un fichier `quizorama-mes-quiz-AAAA-MM-JJ.json` contenant tous les quiz créés sur l’appareil. Rien n’est envoyé sur Internet : le fichier est fabriqué dans le navigateur.
- Nouveau lien « Importer un fichier » : il ajoute les quiz d’un fichier exporté, en tête de liste. Pratique pour sauvegarder ses quiz, les passer sur un autre appareil ou les partager avec quelqu’un.
- Un quiz déjà présent (mêmes titre, thème et questions) n’est pas ajouté une seconde fois.
- Un fichier vient de l’extérieur : seuls les champs connus sont gardés, les textes sont nettoyés et vérifiés avec les mêmes limites que le formulaire (longueurs, thème existant, 20 questions au plus, 3 ou 4 réponses distinctes). Les quiz qui ne les respectent pas sont ignorés et comptés dans le message affiché. Les fichiers de plus de 2 Mo sont refusés.
- Un identifiant déjà utilisé, ou celui d’un quiz préconçu, est remplacé, pour qu’un quiz importé ne récupère pas le meilleur score d’un autre.
- Les identifiants des nouveaux quiz sont désormais uniques même s’ils sont créés dans la même milliseconde.
- Vérifié par 7 nouveaux tests (aller-retour export puis import sur un navigateur vierge, doublons, identifiants, fichiers invalides ou malveillants, recherche vidée après import) et par une vérification visuelle sur ordinateur et sur mobile.

### 2026-12-15 à 15:47 — Nettoyage du code

- `app.js` réorganisé en sections (outils, stockage, scores, accueil, partie, navigation, formulaire) et débarrassé des répétitions : une seule fonction pour écrire dans le stockage du navigateur, une seule pour rendre une carte activable au clavier, des gabarits HTML découpés en petits morceaux lisibles au lieu de lignes de plusieurs centaines de caractères.
- La liste des thèmes n’est plus recopiée trois fois : le filtre et le formulaire de création sont remplis à partir de `data.js`, et la couleur de chaque carte de thème vient aussi de `data.js` (le champ `color` n’était pas utilisé jusqu’ici). Les listes de thèmes suivent désormais l’ordre de l’accueil ; « Histoire » est donc le thème proposé par défaut dans le formulaire.
- Sécurité renforcée : plus aucun style en ligne dans le HTML généré, ce qui permet de retirer `'unsafe-inline'` de la politique de sécurité (`_headers`).
- Correction : quand deux messages s’enchaînaient rapidement (par exemple deux suppressions), le second disparaissait trop tôt.
- Aucun autre changement de comportement ou d’apparence. Vérifié par les 26 tests existants, et par 3 nouveaux tests (absence de style bloqué pendant une partie, listes de thèmes issues de `data.js`, durée des messages), qui échouent avec l’ancien code.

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
