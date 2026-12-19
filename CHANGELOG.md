# Historique des modifications

Chaque modification du projet ajoute une entrée en tête de cette liste, avec la date et l’heure (heure de Paris) et le détail des changements. Les heures des entrées plus anciennes que « Horodatage de l’historique » ont été reprises de l’historique git (heure du commit).

### 2026-12-19 à 18:54 — Animation des boutons

- Les boutons (« Lancer », « Jouer », « Question suivante », « Rejouer »…) réagissent plus nettement : ils montent légèrement au survol avec un mouvement qui ralentit en fin de course, et leur flèche glisse vers l’avant.
- À l’appui, le bouton se tasse brièvement (97 % de sa taille) pour confirmer le clic ; la partie démarre toujours immédiatement, sans attente ajoutée.
- Seuls la position, la transparence et la couleur de fond sont animées, pour rester fluide.
- Si l’appareil demande de réduire les animations, les boutons ne bougent plus du tout : seules les couleurs changent.
- Nouveau test `tests/animation.spec.js` (survol, flèche, appui, réglage « réduire les animations »).

### 2026-12-19 à 18:35 — Nom de domaine quiz-culture-generale-local.com

- Le site a désormais son propre nom de domaine : https://quiz-culture-generale-local.com. Les balises d’aperçu de la page (adresse de référence, adresse et image affichées lors d’un partage dans une messagerie) pointent vers cette adresse ; l’ancienne adresse en `.workers.dev` reste active.
- Correction de la configuration Cloudflare (faite dans le tableau de bord, hors du dépôt) : le domaine était relié au site comme « Route », ce qui ne crée aucun enregistrement DNS, et l’adresse ne répondait pas. Il est maintenant relié comme « Custom Domain ».
- Vérifié avant la modification : le domaine est bien enregistré (registre public des `.com`), il répond avec la page du site et l’image d’aperçu est accessible.
- Le README explique la différence entre « Route » et « Custom Domain », et le test de concordance des adresses vérifie la nouvelle adresse et l’absence de l’adresse `.workers.dev` dans la page.

### 2026-12-19 à 16:25 — Tests de suppression fiabilisés

- Correction des tests « Tout effacer » et « supprimer un quiz » : depuis les fenêtres de confirmation au style du site, l’effacement se fait juste après la fermeture de la fenêtre, et les tests vérifiaient le stockage un instant trop tôt (échec sur la machine de GitHub). Ils attendent désormais que l’effacement soit fait. Le site lui-même n’était pas en cause.
- Vérifié : 24 échecs sur 30 répétitions avant la correction, 60 réussites sur 60 après, puis toute la suite (119 tests).

### 2026-12-19 à 16:20 — Fenêtres de confirmation au style du site

- Les questions « Fermer sans enregistrer ? », « Supprimer le quiz… ? » et « Effacer toutes les questions à revoir ? » ne passent plus par les fenêtres grises du navigateur, mais par une fenêtre aux couleurs du site, qui suit le style choisi (y compris Contraste élevé) et s’adapte au téléphone.
- Les boutons disent ce qu’ils font (« Supprimer », « Tout effacer », « Fermer sans enregistrer » en rouge, « Continuer » ou « Annuler » à côté). Par prudence, le focus est placé sur le choix sans conséquence ; Échap ou un clic sur le fond reviennent à annuler.
- Quand le lien de partage ne peut pas être copié automatiquement, il s’affiche dans cette même fenêtre, déjà sélectionné, au lieu de la fenêtre `prompt()` du navigateur.
- Tests mis à jour (`tests/outils.js` gagne la fonction `repondre`) et nouveau test dans `tests/partage.spec.js` qui vérifie qu’aucune fenêtre native ne s’ouvre plus. Vérifié par captures d’écran en styles Clair, Sombre, Contraste élevé et sur mobile. Le site compte maintenant 119 tests.
- README : ajout des raccourcis clavier, du réglage « réduire les animations » et de la synchronisation entre onglets dans la liste des fonctionnalités.

### 2026-12-19 à 16:17 — Parcours complets testés sur téléphone

- Sur téléphone, les tests ne vérifiaient que l’affichage. Nouveau fichier `tests/mobile.spec.js`, joué sur un téléphone simulé (Pixel 7), au toucher : une partie entière puis la révision de l’erreur commise, et la création d’un quiz suivie d’une partie, sans débordement horizontal de la page.
- `playwright.config.js` lance ce fichier uniquement sur le téléphone simulé. Le site compte maintenant 118 tests.

### 2026-12-19 à 16:16 — Serveur de test limité aux fichiers du site

- Le serveur de test local (`npm run serveur`) servait tous les fichiers du dépôt, y compris `.git`, les tests et la documentation. Il ne sert plus, comme Cloudflare, que les fichiers du site : ceux exclus par `.assetsignore` et `_headers` répondent « Introuvable ». Le site en ligne n’était pas concerné, et ce serveur n’écoute que sur l’ordinateur lui-même.
- Nouveau test dans `tests/securite.spec.js`, qui échouait sur l’ancienne version.

### 2026-12-19 à 16:15 — Contrôle homogène des quiz enregistrés

- Les quiz personnels lus dans le stockage du navigateur ne gardent plus que les champs connus : un champ inconnu ajouté à la main est retiré, et une explication abîmée (pas un texte) est remplacée par l’explication par défaut au lieu de s’afficher « [object Object] ».
- Les icônes des thèmes et les messages des listes vides passent eux aussi par `esc()`, comme tout le reste : rien de dangereux aujourd’hui, mais cela évite une erreur future.
- Nouveau test dans `tests/fonctions.spec.js`, qui échouait sur l’ancienne version. Tous les tests passent (115).

### 2026-12-19 à 16:13 — Erreurs à revoir après modification d’un quiz

- Correction : quand on modifie un de ses quiz, les questions retirées ou réécrites ne restent plus dans « Revoir mes erreurs ». Les autres erreurs sont gardées, y compris celles d’un quiz supprimé, qu’on peut toujours vouloir revoir.
- Nouveau test dans `tests/erreurs.spec.js`, qui échouait sur l’ancienne version (vérifié aussi sur 8 répétitions).

### 2026-12-19 à 16:11 — Onglets synchronisés

- Avec le site ouvert dans plusieurs onglets, un changement fait dans l’un (quiz créé, modifié ou importé, meilleur score, erreurs à revoir, mode chrono, style du site) apparaît aussitôt dans les autres, sans recharger. Une partie en cours n’est pas interrompue.
- Nouveau test dans `tests/mes-quiz.spec.js`, qui échouait sur l’ancienne version.

### 2026-12-19 à 16:10 — Raccourcis clavier pendant une partie

- On peut répondre au clavier avec les touches 1 à 4 ou A à D (majuscule ou minuscule), puis passer à la question suivante avec Entrée. Les autres touches, et celles combinées à Ctrl, Cmd ou Alt, ne font rien ; la saisie dans la fenêtre de création n’est pas gênée.
- Un rappel discret des raccourcis s’affiche sous les réponses sur ordinateur (masqué sur les écrans tactiles), et chaque réponse annonce son raccourci aux lecteurs d’écran.
- Nouveaux tests dans `tests/quiz.spec.js`.

### 2026-12-19 à 16:09 — Messages affichés plus longtemps

- Les messages temporaires (quiz enregistré, lien copié, import…) disparaissaient après 2,6 secondes, trop vite pour les lire. Ils restent désormais 4 secondes au moins, davantage pour les longs messages, et 10 secondes au plus.
- Tests mis à jour et ajoutés dans `tests/affichage.spec.js`.

### 2026-12-19 à 16:08 — Réglage « réduire les animations » respecté

- Quand l’appareil demande de réduire les animations (réglage d’accessibilité du système), le site ne fait plus de défilement doux et les boutons, cartes et messages ne bougent ni ne glissent plus. Sans ce réglage, rien ne change.
- Nouveau test dans `tests/accessibilite.spec.js`.

### 2026-12-19 à 16:08 — Barre du navigateur aux couleurs du style

- Sur téléphone, la barre du navigateur prenait toujours la couleur claire, même avec les styles Sombre, Océan, Rose ou Contraste élevé. Elle prend désormais la couleur de fond du style affiché, y compris en « Automatique » quand l’appareil passe en mode sombre.
- Nouveau test dans `tests/theme.spec.js`, qui échouait sur l’ancienne version.

### 2026-12-19 à 16:08 — Meilleurs scores abîmés ignorés

- Correction : un meilleur score modifié à la main ou abîmé dans le stockage du navigateur pouvait s’afficher tel quel (par exemple « 3 / 0 »). Un score impossible (total nul, score négatif ou supérieur au total) est désormais ignoré, puis remplacé par le prochain score obtenu.
- Nouveau test dans `tests/fonctions.spec.js`, qui échouait sur l’ancienne version.

### 2026-12-19 à 16:07 — Lien partagé ouvert pendant la création d’un quiz

- Correction : un lien de quiz partagé ouvert pendant que la fenêtre « Créer un quiz » était ouverte affichait le quiz reçu derrière cette fenêtre. Elle est désormais fermée d’abord ; s’il y a des modifications, une confirmation est demandée, et refuser garde le travail en cours (un message indique de rouvrir le lien ensuite).
- Nouveau test dans `tests/partage.spec.js`, qui échouait sur l’ancienne version.

### 2026-12-19 à 16:07 — Bouton « Précédent » après un lien du menu

- Correction : après un clic sur « Découvrir », « Mes quiz » ou le logo pendant une partie, le bouton « Précédent » du navigateur semblait ne rien faire au premier appui (il revenait sur une étape « partie » invisible). Le lien remplace désormais cette étape, et « Précédent » ramène directement en haut de l’accueil.
- Nouveau test dans `tests/navigation.spec.js`, qui échouait sur l’ancienne version.

### 2026-12-19 à 16:06 — Site hors connexion plus rapide sur réseau lent

- Correction : sur un réseau très lent mais pas coupé (métro, wifi saturé), le site pouvait attendre très longtemps avant de s’afficher. Il attend désormais 3 secondes au plus, puis affiche la copie gardée sur l’appareil ; la réponse du réseau, si elle arrive ensuite, met cette copie à jour.
- L’icône Apple et l’icône « maskable » sont aussi gardées pour le mode hors connexion. Le nom du cache passe à `quizorama-v2`, ce qui efface l’ancienne copie.
- Nouveau fichier `tests/service-worker.spec.js` : le service worker est testé avec un réseau, un cache et une horloge simulés (en ligne, hors ligne, réseau lent avec ou sans copie, erreur du serveur). Vérifié qu’il échoue sur l’ancienne version.

### 2026-12-19 à 15:41 — Mode « Revoir mes erreurs »

- Chaque question ratée, ou restée sans réponse quand le chrono est activé, est gardée sur l’appareil avec son thème. Elle disparaît de la liste dès qu’on y répond juste, dans n’importe quel quiz (préconçu, personnel, reçu par lien ou au hasard).
- Nouveau bloc « Revoir mes erreurs » sur l’accueil, sous « Questions au hasard » : il indique le nombre de questions à revoir et lance une révision de 10 questions au plus, dans un ordre différent à chaque fois. Il n’apparaît que s’il y a des erreurs.
- En fin de partie, un bouton « Revoir mes erreurs » est proposé dès qu’une question a été ratée. Après une révision, le résultat indique combien de questions restent à revoir ; les révisions n’ont pas de meilleur score.
- Bouton « Tout effacer » (avec confirmation) pour vider la liste. Elle est limitée aux 100 erreurs les plus récentes.
- Les données enregistrées sont contrôlées à la lecture : une liste abîmée ou trafiquée est ignorée, et le texte reste échappé avant affichage.
- Sur téléphone, le bouton « Revoir » occupe la largeur disponible, comme les contrôles du bloc au-dessus. Vérifié par capture d’écran sur ordinateur et sur mobile.
- Nouveaux tests (`tests/erreurs.spec.js`) : enregistrement des erreurs, révision, retrait après une bonne réponse, chrono, effacement et données piégées. Le site compte maintenant 98 tests.

### 2026-12-19 à 15:14 — Relecture et ajustement des questions

- Correction d’une tournure maladroite dans l’explication du Christ Rédempteur (« depuis… depuis »).
- Explication du marathon précisée : 42,195 km est la distance courue aux Jeux de Londres en 1908, devenue officielle seulement en 1921.
- Trois questions trop faciles pour un quiz « Difficile » sont remplacées : l’échiquier et le guacamole (« Pour les fins connaisseurs ») cèdent la place au palindrome et au chiffre romain D ; les Jeux olympiques antiques (« Pour les vrais mordus ») aux premiers Jeux modernes d’Athènes en 1896.
- Nouveau test de relecture dans `tests/quiz.spec.js` : apostrophes typographiques, espaces en trop, ponctuation finale et mots outils répétés dans une même explication. Vérifié qu’il échoue sur l’ancienne version.

### 2026-12-16 à 23:23 — Style « Contraste élevé »

- Nouveau style pour les personnes malvoyantes : fond noir, texte blanc, accents jaunes et bordures marquées.
- Les bonnes et mauvaises réponses y sont aussi signalées par ✓ et ✗, sans dépendre de la couleur.
- Nouveau test dans `tests/theme.spec.js`.

### 2026-12-16 à 23:15 — Correction des tests de mise en ligne

- Correction : le nouveau fichier `theme.js` est déclaré parmi les fichiers du site à mettre en ligne (test et README). Vérifié en relançant tous les tests après enregistrement des fichiers.

### 2026-12-16 à 20:58 — Choix du style du site

- Un menu en haut de page permet à chacun de choisir son style : Automatique, Clair, Sombre, Océan ou Rose. Le choix est gardé sur l’appareil.
- Par défaut (« Automatique »), le site suit le réglage clair ou sombre de l’appareil.
- Les couleurs de `styles.css` passent par des variables, et les gris très proches sont regroupés : le style clair peut varier très légèrement.
- Sur les petits téléphones, le lien « Découvrir » et la mention « 100 % local » sont masqués pour laisser la place au menu.
- Nouveaux tests (`tests/theme.spec.js`).

### 2026-12-16 à 08:56 — Audit de sécurité et durcissement

- Audit de sécurité du site, en local et en ligne. Les injections de code dans tous les champs, les liens de partage piégés ou malformés, la bombe de décompression, les fichiers d’import piégés, le stockage local trafiqué et la lecture des fichiers internes du dépôt sur le site en ligne ont tous échoué : aucune faille critique ni grave.
- En-têtes de sécurité renforcés : la page est isolée des fenêtres ouvertes par d’autres sites (`Cross-Origin-Opener-Policy`), davantage de fonctions du navigateur sont désactivées (paiement, USB, Bluetooth, capteurs…), et les images `data:`, inutilisées, ne sont plus autorisées.
- L’écran d’un quiz reçu par lien précise qu’il a été écrit par la personne qui l’a envoyé, sans vérification par Quizorama : un lien piégé ne peut plus faire passer un faux message pour un message du site.
- Correction : le serveur de test (`npm run serveur`) plantait sur une adresse malformée (comme `/%E0%A4%A`) ; il répond désormais par une erreur 400. Le site en ligne n’était pas concerné.
- Nouveau fichier de tests `tests/securite.spec.js`, qui rejoue les attaques de l’audit. Les tests des en-têtes, de l’avertissement et du serveur échouent sur l’ancienne version.

### 2026-12-16 à 08:37 — Nouvelle adresse du site

- Le site a une nouvelle adresse, sans nom de personne : https://quiz-culture-generale-local.quizorama.workers.dev. L’ancienne adresse ne fonctionne plus.
- Les balises d’aperçu de `index.html` (adresse canonique, lien et image affichés lors d’un partage) et le README pointent vers cette nouvelle adresse.
- Nouveau test : l’adresse est la même dans `index.html` et dans le README, et l’ancienne adresse n’apparaît plus nulle part.

### 2026-12-15 à 19:44 — Tests des fonctions de calcul

- Nouveau fichier `tests/fonctions.spec.js` : les fonctions de `app.js` qui ne touchent pas à l’affichage sont testées directement, sans passer par les clics. Cela couvre l’échappement du HTML, l’accord des pluriels, le découpage des « autres réponses », la validation et le nettoyage des quiz importés (limites de longueur, nombre de choix, choix en double, thème inconnu), l’encodage des liens de partage et son décodage (y compris un lien abîmé), le mélange des réponses et le tirage des questions au hasard.
- Ces tests sont plus rapides et désignent plus précisément la fonction en cause quand quelque chose casse. Le site compte maintenant 79 tests automatiques.

### 2026-12-15 à 19:42 — Application installable et hors connexion

- Le site peut s’installer comme une application : « Ajouter à l’écran d’accueil » sur téléphone, ou icône d’installation dans la barre d’adresse sur ordinateur. Il s’ouvre alors en plein écran, avec son nom et l’icône « Q » (nouveaux fichiers `manifest.webmanifest`, `icon-192.png`, `icon-512.png` et `icon-maskable-512.png`, tirés de `favicon.svg`).
- Après une première visite, le site fonctionne sans connexion (métro, avion…) : un service worker (`sw.js`) garde une copie des fichiers sur l’appareil. En ligne, c’est toujours la dernière version publiée qui s’affiche, et la copie se met à jour au passage. Seuls les liens vers Wikipédia demandent une connexion.
- Rien ne change à l’ouverture directe de `index.html` depuis le disque : le service worker n’est utilisé que sur le site en ligne.
- Nouveaux tests (`tests/hors-ligne.spec.js`) : le site est rechargé et un quiz joué avec la connexion coupée, après vérification que ce test échoue sans le service worker.

### 2026-12-15 à 19:39 — Questions au hasard et mode chrono

- Nouveau bloc « Questions au hasard » sous les thèmes : 10 questions tirées parmi les 180 des quiz préconçus, tous thèmes mélangés, différentes à chaque partie (y compris en cliquant sur « Rejouer »). On peut se limiter à un niveau (Facile, Moyen ou Difficile) ; le thème de chaque question reste affiché pendant la partie.
- Un meilleur score est gardé pour les questions au hasard, un par niveau choisi, et affiché dans le bloc.
- Mode chrono facultatif (case à cocher, retenue sur l’appareil) : 20 secondes par question, pour tous les quiz. Le compte à rebours passe en rouge dans les 5 dernières secondes ; une fois le temps écoulé, la question compte comme une erreur et la bonne réponse s’affiche. Le chrono s’arrête dès qu’on répond ou qu’on quitte la partie.
- Nouveaux tests (`tests/hasard.spec.js`) ; le chrono y est testé avec une horloge simulée, sans attendre réellement.

### 2026-12-15 à 19:37 — Six nouveaux quiz et niveaux de difficulté

- Un troisième quiz par thème, plus exigeant : « Pour les fins connaisseurs », « Énigmes du passé », « Défis scientifiques », « Le tour du monde expert », « Chefs-d’œuvre et créateurs » et « Pour les vrais mordus ». Le site compte désormais 18 quiz et 180 questions, toutes avec une explication et un lien Wikipédia.
- Chaque quiz préconçu a un niveau (Facile, Moyen ou Difficile), affiché sur sa carte à côté du nombre de questions.
- Les tests vérifient que chaque thème propose un quiz de chaque niveau, et qu’aucune question n’est en double.

### 2026-12-15 à 19:34 — Accessibilité et brouillons protégés

- Les cartes des thèmes sont désormais de vrais boutons, et les quiz proposés au choix d’un thème ont un titre-bouton qui couvre toute la carte : les lecteurs d’écran les annoncent correctement, et la navigation au clavier fonctionne sans code spécial.
- À chaque changement d’écran pendant une partie (choix du quiz, nouvelle question, résultat, quiz partagé), le focus passe sur le titre : les lecteurs d’écran annoncent la nouvelle question, et la touche Tab mène directement aux réponses. Auparavant, toute la zone de jeu était relue à chaque changement.
- La barre de progression est annoncée comme telle (« Question 2 sur 10 »).
- Un contour net signale l’élément sélectionné au clavier, sur tout le site.
- Fermer la fenêtre de création ou de modification d’un quiz (bouton ×, clic à côté ou touche Échap) demande confirmation si quelque chose a été saisi ou modifié : un clic malheureux ne fait plus perdre un quiz en cours d’écriture. Sans modification, la fenêtre se ferme directement.
- Nouveaux tests (`tests/accessibilite.spec.js`), vérifiés en échec sur l’ancienne version.

### 2026-12-15 à 19:31 — Historique séparé et mises à jour surveillées

- L’historique des modifications quitte le `README.md` pour ce fichier `CHANGELOG.md` : le README redevient une présentation courte du projet, et l’historique, qui s’allonge à chaque modification, garde toute sa place ici.
- Les consignes pour Claude (`CLAUDE.md`) indiquent désormais d’écrire les nouvelles entrées dans `CHANGELOG.md`.
- Dependabot surveille chaque semaine les outils de test (`package.json`) et les actions GitHub utilisées par les tests automatiques, et propose une pull request quand une mise à jour est disponible. Le site lui-même n’a aucune dépendance.
- `CHANGELOG.md` et la configuration de Dependabot ne sont pas mis en ligne (`.assetsignore`).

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
