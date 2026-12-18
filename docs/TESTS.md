# TESTS — Curtis

> Plan de test de Curtis V1 : ce qui est testé, à quel niveau, avec quels outils, sur quels environnements et quelles données, et comment chaque campagne est jouée puis rendue.

## 1. Stratégie

Tester, c'est comparer un résultat attendu à un résultat obtenu ; un refus attendu qui se produit est un succès. Curtis teste son **comportement**, pas son implémentation : un test ne doit casser que si ce que l'utilisateur observe change.

| Niveau | Ce qui est testé | Outil | Repère |
|---|---|---|---|
| Unitaire | La logique pure : classes du domaine (`belongsTo`, `distributeTracks`, `isExpired`…), validation des entrées | Vitest | ≈ 20 % |
| Intégration | Repositories, services et routes de l'API sur une vraie base PostgreSQL ; composants de l'interface | Vitest, Testing Library | ≈ 70 % |
| Base de données | Jeu d'essai, contraintes, droits (RLS) et cascades de la base créée par les migrations | SQL ([`db/tests.sql`](../db/tests.sql)) | — |
| Acceptation | Les parcours critiques, de bout en bout, dans de vrais navigateurs | Playwright | ≈ 10 % |

Familles couvertes :

- **fonctionnelle** : à tous les niveaux ;
- **sécurité** : authentification, appartenance des ressources (403), droits en base, recherche de secrets et audit des dépendances ;
- **utilisabilité et accessibilité** : axe-core dans les tests de bout en bout, puis parcours manuel au clavier et au lecteur d'écran ([`ARCHITECTURE.md`](./ARCHITECTURE.md) § 7) ;
- **compatibilité** : Playwright sur Chromium et sur WebKit, le moteur de Safari.

Seuls les services externes sont remplacés par des doublures : envoi des e-mails, Deezer, Gemini, Supabase Storage. Le code de Curtis et sa base sont toujours testés pour de vrai.

## 2. Environnements et données

- **Poste de développement** : deux bases PostgreSQL 17 sous Docker Compose ([`compose.yaml`](../compose.yaml)), l'une pour le développement, l'autre pour les tests, en mémoire vive (`tmpfs`) et recréée à chaque démarrage. Les migrations sont appliquées à la base de test avant les tests d'intégration ; les tests se relancent à chaque sauvegarde, pour un retour en quelques secondes.
- **Intégration continue** ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) : à chaque pull request et à chaque push sur `dev`, `staging` et `main`. Une pull request ne se fusionne que si tous les jobs passent.
- **Données** : le jeu d'essai [`db/seed.sql`](../db/seed.sql) pour la base ; des fabriques dans le code de test. Chaque test crée ses propres données : l'ordre d'exécution ne compte pas.

## 3. Critères

- Un cas est réussi quand le résultat obtenu est le résultat attendu.
- Couverture visée : 70 à 85 % du code, comme repère et non comme but.
- Une campagne est close quand tous les cas passent et que chaque anomalie ouverte a son issue.

## 4. Cas de test

Chaque user story reçoit ses cas, tirés de ses critères d'acceptation : préconditions, étapes et données, résultat attendu, résultat obtenu.

| Réf. | User story | Préconditions | Étapes et données | Résultat attendu | Résultat obtenu |
|---|---|---|---|---|---|
| US01-01 | US-01 | Aucun compte pour l'adresse | Inscription : nom, adresse, mot de passe de 12 caractères au moins, langue | 201 ; compte non confirmé, adresse en minuscules, mot de passe gardé en empreinte Argon2id | Conforme |
| US01-02 | US-01 | Aucun compte pour l'adresse | Inscription valide | Un e-mail part vers l'adresse inscrite, avec un lien vers la page de confirmation du front, valable 24 heures ; la base ne garde que l'empreinte du jeton | Conforme |
| US01-03 | US-01 | Aucun compte pour l'adresse | Inscription avec l'anglais comme langue | E-mail en anglais | Conforme |
| US01-04 | US-01 | Un compte confirmé existe pour l'adresse | Nouvelle inscription avec la même adresse, en majuscules, et un autre nom | Même réponse qu'une inscription réussie ; compte inchangé, aucun e-mail | Conforme |
| US01-05 | US-01 | — | Adresse mal formée ou absente ; mot de passe de 11 caractères ou nul ; nom vide, fait d'espaces ou de 51 caractères ; langue inconnue ; champ inconnu | 400, avec le champ en cause ; aucun compte, aucun e-mail | Conforme |
| US01-06 | US-01 | — | Valeurs limites : mot de passe de 12 caractères, nom de 50 caractères, nom avec accents, apostrophe et esperluette | Inscription acceptée, nom gardé tel quel | Conforme |
| US01-07 | US-01 | Resend refuse l'envoi (doublure) | Inscription valide | 500 | Conforme |
| US01-08 | US-01 | Compte non confirmé, avec son jeton de confirmation valable | Envoi du jeton du lien | 204 ; adresse confirmée | Conforme |
| US01-09 | US-01 | Adresse déjà confirmée par ce lien | Nouvel envoi du même jeton | 400 ; le jeton n'existe plus en base | Conforme |
| US01-10 | US-01 | Compte non confirmé | Envoi d'un jeton expiré, d'un jeton inconnu ou d'un jeton de réinitialisation du mot de passe | 400 ; adresse toujours non confirmée | Conforme |
| US01-11 | US-01 | Un lien expiré, un lien déjà utilisé, un jeton inconnu | Envoi de chacun | La même réponse 400 pour les trois | Conforme |
| US01-12 | US-01 | — | Jeton mal formé | 400 | Conforme |
| US01-13 | US-01 | Une inscription jamais confirmée existe pour l'adresse | Nouvelle inscription avec la même adresse, en majuscules, un autre nom, un autre mot de passe, l'anglais | Même réponse ; un seul compte, avec les nouvelles données ; un nouvel e-mail, et seul son jeton reste en base | Conforme |
| US01-14 | US-01 | Compte confirmé | Connexion avec le bon mot de passe, l'adresse en minuscules puis en majuscules | 204 ; cookie de session `HttpOnly`, `Secure`, `SameSite=Lax` ; la base ne garde que l'empreinte du jeton, valable 30 jours | Conforme |
| US01-15 | US-01 | Compte confirmé | Connexion avec un mot de passe faux, puis avec une adresse inconnue | 401, la même réponse dans les deux cas ; aucune session ouverte | Conforme |
| US01-16 | US-01 | Compte non confirmé | Connexion avec le bon mot de passe, puis avec un mot de passe faux | 403, puis 401 : seul qui connaît le mot de passe apprend que l'adresse attend sa confirmation ; aucune session ouverte | Conforme |
| US01-17 | US-01 | — | Connexion sans mot de passe | 400 | Conforme |
| US01-18 | US-01 | Compte confirmé, connecté | Lecture du compte (`GET /auth/me`) avec le cookie de session | 200 : nom, adresse et langue, jamais l'empreinte du mot de passe | Conforme |
| US01-19 | US-01 | Compte confirmé | Lecture du compte sans cookie, avec un jeton inconnu, puis avec une session expirée | 401 dans les trois cas | Conforme |
| US01-20 | US-01 | Compte confirmé, connecté | Déconnexion avec le cookie de session | 204 ; session supprimée, cookie effacé ; l'ancien jeton reçoit 401 | Conforme |
| US01-21 | US-01 | Compte confirmé, connecté | Déconnexion sans cookie | 204 ; aucune session fermée | Conforme |
| US01-22 | US-01 | Compte confirmé | Cinq connexions avec un mot de passe faux en une minute, puis une avec le bon | 429 à la sixième ; aucune session ouverte | Conforme |
| US01-23 | US-01 | — | Six lectures du compte (`GET /auth/me`) en une minute | Jamais 429 : cette route n'est pas limitée | Conforme |
| US01-24 | US-01 | Aucun compte pour l'adresse | Inscription avec l'anglais comme langue | Le lien de l'e-mail ouvre la page de confirmation en anglais (`/en/confirm-email`) | Conforme |
| US01-25 | US-01 | — | Écran d'inscription en français : nom, adresse, mot de passe de 12 caractères | L'inscription part vers l'API avec la langue `fr` ; l'écran annonce « Vérifie ta boîte » | Conforme |
| US01-26 | US-01 | — | Formulaire envoyé vide, puis avec un nom de 51 caractères, un nom fait d'espaces et un mot de passe de 11 caractères | Un message par champ, lu avec le champ ; le focus va au premier champ en erreur ; rien ne part vers l'API | Conforme |
| US01-27 | US-01 | Inscription envoyée | « Renvoyer l'e-mail » | La même inscription repart vers l'API ; « Un nouvel e-mail vient de partir. » | Conforme |
| US01-28 | US-01 | L'API refuse (429), puis ne répond pas | Envoi du formulaire | Le message de la limite des essais, puis celui de l'échec ; le formulaire reste affiché | Conforme |
| US01-29 | US-01 | — | Écran d'inscription en anglais | Écran en anglais ; l'inscription part avec la langue `en` | Conforme |
| US01-30 | US-01 | Lien de confirmation avec son jeton | Ouverture de la page, puis clic sur « Confirmer mon adresse » | Rien ne part à l'ouverture ; au clic, le jeton part vers l'API ; « Adresse confirmée » | Conforme |
| US01-31 | US-01 | Lien expiré ou déjà utilisé (400) ; lien sans jeton | Confirmation | « Ce lien ne fonctionne plus », avec un lien vers l'inscription ; sans jeton, rien ne part vers l'API | Conforme |
| US01-32 | US-01 | L'API est en panne (500) | Clic sur « Confirmer mon adresse » | Un message d'échec ; le bouton reste là pour réessayer | Conforme |
| US01-33 | US-01 | — | Écran de connexion : adresse et mot de passe | La session s'ouvre (`POST /auth/login`) ; l'écran mène à « Mes projets » | Conforme |
| US01-34 | US-01 | — | Connexion avec une adresse mal formée et un mot de passe vide | Un message par champ ; le focus va au premier ; rien ne part vers l'API | Conforme |
| US01-35 | US-01 | L'API répond 401, puis 403, puis 429 | Connexion | « Adresse ou mot de passe incorrect. », puis la demande de confirmer l'adresse, puis la limite des essais ; l'écran ne change pas | Conforme |
| US01-36 | US-01 | — | Liens entre les écrans du compte | De la connexion vers l'inscription ; de l'inscription, de « Vérifie ta boîte » et de l'adresse confirmée vers la connexion | Conforme |
| US01-37 | US-01 | Utilisateur connecté | Panneau des préférences, puis « Se déconnecter » | Le nom de la personne dans la section « Compte » ; la session se ferme (`POST /auth/logout`) et l'écran mène à la connexion ; sans session, pas de section « Compte » | Conforme |
| US01-38 | US-01 | L'API est en panne (500) | « Se déconnecter » | Un message d'échec ; l'écran ne change pas | Conforme |
| SEC-01 | Toutes | — | Écriture (déconnexion) avec l'en-tête `Origin` du front | 204 | Conforme |
| SEC-02 | Toutes | — | Écriture avec l'en-tête `Origin` d'un autre site, puis sans en-tête `Origin` | 403 dans les deux cas | Conforme |
| SEC-03 | Toutes | — | Lecture (`GET /health`) sans en-tête `Origin` | 200 | Conforme |
| PRJ-01 | US-03 | Utilisateur connecté | Création d'un projet : titre et format C60 | 201 avec l'identifiant ; projet de l'utilisateur, au format choisi, avec les réglages du modèle Sombre et deux étiquettes A et B | Conforme |
| PRJ-02 | US-03 | Utilisateur connecté | Création avec un format inconnu (C120), puis avec un titre fait d'espaces | 400 ; aucun projet | Conforme |
| PRJ-03 | US-03 | L'utilisateur a déjà un projet « Nuit blanche » | Création d'un second projet du même titre, puis du même titre par un autre utilisateur | 409, puis 201 : un titre est unique par utilisateur | Conforme |
| PRJ-04 | US-03 | — | Création sans session | 401 | Conforme |
| PRJ-05 | US-02 | Projet de l'utilisateur, avec deux morceaux écrits dans le désordre | Lecture du projet | 200 : titre, format et capacité d'une face, morceaux dans l'ordre de la liste | Conforme |
| PRJ-06 | US-02 | Projet d'un autre utilisateur ; projet inconnu ; identifiant non numérique | Lecture du projet | 403 ; 404 ; 400 | Conforme |
| PRJ-07 | US-02 | Deux projets de l'utilisateur, un projet d'un autre | Lecture de la liste (`GET /projects`) | 200 : ses deux projets seulement, du plus récemment modifié au plus ancien | Conforme |
| PRJ-08 | US-02 | Projet de deux morceaux (257 et 371 s), exporté une fois | Lecture de la liste | Format, titre, date de création, 2 titres, 628 s, prêt, couleurs de la J-card (modèle Sombre) | Conforme |
| PRJ-09 | US-02 | Trois projets, dont deux exportés | Liste filtrée sur les brouillons, puis sur les projets prêts | Le brouillon, puis les deux projets prêts ; les effectifs 3, 1 et 2 dans les deux réponses | Conforme |
| PRJ-10 | US-02 | 21 projets | Lecture des pages 1, 2 et 3 | 20 projets et 2 pages, puis 1 projet, puis aucun | Conforme |
| PRJ-11 | US-02 | Aucun projet | Lecture de la liste | Liste vide, effectifs à zéro, une page | Conforme |
| PRJ-12 | US-02 | — | Filtre inconnu, page 0, page « deux », paramètre inconnu ; puis lecture sans session | 400 dans les quatre cas ; 401 | Conforme |
| PRJ-13 | US-02 | Deux projets, l'un prêt, l'autre brouillon | Écran « Mes projets » | Chaque carte : pochette aux couleurs de la J-card avec le format, titre, « Créé le … », nombre de titres et durée, état ; « Nouveau projet » | Conforme |
| PRJ-14 | US-02 | Deux pages ; l'utilisateur sur la seconde | Filtre « Brouillons » ; « Page suivante » | Le filtre est lu depuis la page 1 et signalé ; la page suivante est lue | Conforme |
| PRJ-15 | US-02 | Aucun projet | Écran « Mes projets » | « Aucune mixtape pour l'instant. » et « Nouveau projet » | Conforme |
| PRJ-16 | US-02 | Pas de session (401) ; panne (500), puis l'API répond ; couleur de pochette mal formée | Écran « Mes projets » | L'invitation à se connecter ; un message d'échec, puis la liste après « Réessayer » ; la réponse refusée | Conforme |
| PRJ-17 | US-02 | Page anglaise | Écran « Mes projets » | La date et le nombre de titres écrits en anglais | Conforme |
| PRJ-18 | US-02 | Grand écran, utilisateur connecté | Colonne de navigation | L'écran en cours signalé ; le nom de la personne connectée | Conforme |
| PRJ-19 | US-03 | — | Écran « Nouveau projet » : titre et format C90 | Le projet part vers l'API (`POST /projects`) ; l'écran mène à « Mes projets » | Conforme |
| PRJ-20 | US-03 | — | Ouverture de l'écran « Nouveau projet » | Le format C60 choisi ; chaque format annoncé avec la durée d'une face | Conforme |
| PRJ-21 | US-03 | — | Titre vide, puis de 101 caractères | Un message sous le titre, le focus sur le champ ; rien ne part vers l'API | Conforme |
| PRJ-22 | US-03 | Titre déjà pris (409) ; session expirée (401) ; panne (500) | Envoi du formulaire | Le message sous le titre ; l'invitation à se reconnecter ; un message d'échec | Conforme |
| PRJ-23 | US-02 | Deux projets | Écran « Mes projets » : clic sur une carte | Le projet s'ouvre à sa liste des titres (`/projects/tracklist?id=…`) ; un clic n'importe où sur la carte l'ouvre, et au clavier la carte entière montre le focus | Conforme |
| US03-01 | US-03 | Projet de l'utilisateur | Ajout de deux morceaux (titre, artiste, durée) | 201 ; le second se place en fin de liste ; la réponse donne le projet à jour, avec un identifiant par morceau | Conforme |
| US03-02 | US-03 | Liste de deux morceaux | Modification du deuxième (titre, artiste, durée), puis d'un seul champ d'un morceau | 200 ; le morceau garde sa place et sa face ; un champ absent garde sa valeur | Conforme |
| US03-03 | US-03 | Liste de trois morceaux | Suppression du deuxième ; déplacement du troisième en tête | Positions renumérotées sans trou ; un morceau déplacé garde son identifiant | Conforme |
| US03-04 | US-03 | Projet de l'utilisateur | Ajout avec un titre fait d'espaces, un artiste vide et une durée nulle | 400, un message par champ ; rien n'est enregistré | Conforme |
| US03-05 | US-03 | Liste d'un seul morceau | Suppression de ce morceau | Le projet existe toujours, avec une liste vide | Conforme |
| US03-06 | US-03 | Liste d'un morceau | Suppression ou déplacement vers une position sans morceau ; ajout sur le projet d'un autre utilisateur ; ajout sans session | 404 ; 403 ; 401 ; la liste ne change pas | Conforme |
| US03-07 | US-03 | Projet de l'utilisateur, avec des titres sur ses deux faces | Ouverture de l'étape 1 (`/projects/tracklist?id=…`) | Le projet de l'adresse : son titre dans la barre, « Étape 1 / 5 », la face A, sa jauge et ses titres (numéro, titre, artiste, durée) | Conforme |
| US03-08 | US-03 | Projet sans titre | Étape 1 | « Aucun titre pour l'instant », sans jauge | Conforme |
| US03-09 | US-03 | Pas de session (401) ; projet d'un autre (403) ; projet inconnu (404) ; adresse sans identifiant valable ; panne (500) | Ouverture de l'étape 1 | L'invitation à se connecter ; « Ce projet est introuvable. » dans les trois cas suivants, sans appel à l'API pour l'adresse ; un message d'échec, puis le projet après « Réessayer » | Conforme |
| US03-10 | US-03 | Projet sans titre | Ajout d'un titre : titre, artiste, durée « 4:23 » | Le titre part vers l'API (`POST /projects/:id/tracks`) avec la version lue (`If-Match`) ; la liste le montre ; « Ajouté à la face A. » ; le formulaire se vide et rend le focus au titre | Conforme |
| US03-11 | US-03 | Projet sans titre | Deux ajouts à la suite | Le second part avec la version rendue par le premier | Conforme |
| US03-12 | US-03 | — | Ajout d'un formulaire vide ; d'un titre et d'un artiste de 151 caractères ; d'une durée « 4:7 », puis « 0:00 » | Un message par champ, lu avec le champ ; le focus au premier en erreur ; rien ne part vers l'API | Conforme |
| US03-13 | US-03 | Un autre appareil a changé le projet (412) ; session expirée (401) ; panne (500) | Ajout d'un titre | Le projet relu, avec le message « Le projet a changé sur un autre appareil… » ; l'invitation à se reconnecter ; un message d'échec ; la saisie reste, le focus revient au titre | Conforme |
| US03-14 | US-03 | Liste non vide | « Ajouter un titre » | Le formulaire s'ouvre, le focus sur le champ du titre | Conforme |
| US03-15 | US-03 | Liste de six titres | Toucher sur un titre, puis sur un autre, puis de nouveau | Le titre s'ouvre sur place, ses champs remplis (`aria-expanded`) ; un seul titre ouvert à la fois ; un second toucher le referme | Conforme |
| US03-16 | US-03 | Titre ouvert | Titre modifié, puis durée « 4:30 » ; chaque champ quitté | Seul le champ changé part (`PATCH /projects/:id/tracks/:position`), avec la version lue, la durée en secondes ; « Enregistré. » ; un champ quitté sans changement n'envoie rien | Conforme |
| US03-17 | US-03 | Titre ouvert | Artiste vidé, puis champ quitté | « L'artiste est obligatoire », lu avec le champ ; rien ne part vers l'API | Conforme |
| US03-18 | US-03 | Titre ouvert | Deux champs modifiés à la suite | Les écritures passent une par une : la seconde part avec la version rendue par la première | Conforme |
| US03-19 | US-03 | Suppression d'un titre encore en attente de sa réponse | Modification d'un autre titre | La modification attend la suppression, puis vise le titre à sa nouvelle position, avec la nouvelle version | Conforme |
| US03-20 | US-03 | Liste de six titres, puis d'un seul | « Supprimer ce titre » | `DELETE /projects/:id/tracks/:position` avec la version lue ; la liste renumérotée sans trou ; un message nomme le titre supprimé et reçoit le focus ; le dernier titre supprimé, le projet reste, avec l'état vide | Conforme |
| US03-21 | US-03 | Un autre appareil a changé le projet (412) ; session expirée (401) ; panne de la suppression (500) | Modification, puis suppression | Le projet relu, avec un message ; l'invitation à se reconnecter ; un message d'échec, le titre toujours là | Conforme |
| US03-22 | US-03 | Cinq titres sur la face A | Poignée de « Ceremony » au clavier : Espace, flèche bas, Espace | `PATCH /projects/:id/tracks/1` avec `{ position: 2 }` et la version lue ; la liste renumérotée ; consigne et annonces en français | Conforme |
| US03-23 | US-03 | Réponse de l'API en attente, puis refus (500) | Déplacement d'un titre | Pendant l'envoi, le titre est déjà à sa nouvelle place ; sur un refus, il revient à l'ancienne, avec un message | Conforme |
| US03-24 | US-03 | — | Titre pris puis reposé à sa place ; puis Échap pendant un déplacement | Rien ne part vers l'API ; l'annulation est annoncée | Conforme |
| US03-25 | US-03 | Navigateur | Glisser une poignée à la souris, puis au doigt | Le titre change de place, la liste se renumérote ; la ligne déplacée prend l'état « Dragging » de la maquette | Conforme |
| US05-01 | US-05 | Projet C46 (1 380 s par face) | Ajout de morceaux de 1 000, 300 et 200 s | Faces A, A, puis B : la face A est remplie dans l'ordre de la liste | Conforme |
| US05-02 | US-05 | Deux morceaux sur la face A | Premier morceau passé sur la face B, puis ajout d'un morceau et suppression d'un autre | Le choix de face est gardé | Conforme |
| US05-03 | US-05 | Un morceau passé à la main sur la face B | Répartition demandée | Toute la liste est répartie de nouveau, en repartant de zéro | Conforme |
| US05-04 | US-05 | C60 : 20:44 de titres sur la face A, un titre sur la face B | Étape 1, puis bascule sur la face B | « 20:44 / 30:00 » et « Il reste 9:16 sur cette face » ; la face B et sa jauge, numérotée à son tour à partir de 01 | Conforme |
| US05-05 | US-05 | Face A de 27:18, puis de 32:14, sur une C60 | Jauge de la face A | « Face presque pleine — il reste 2:42 » (moins de 5 minutes libres), puis « Dépassement de 2:14 — retirer un titre » : l'état écrit, pas seulement en couleur | Conforme |
| US05-06 | US-05 | Face A presque pleine | Ajout d'un titre qui n'y tient plus | L'API le range sur la face B ; l'écran passe sur la face B et dit « Ajouté à la face B. » | Conforme |
| US05-07 | US-05 | Titre ouvert sur la face A ; puis un titre de la face B | « Passer sur la face B », puis « Passer sur la face A » proposé | `PATCH /projects/:id/tracks/:position` avec `{ listeningSide: 'B' }` et la version lue ; le titre quitte la face A, un message le dit et reçoit le focus ; il est sur la face B ; un refus (500) est signalé | Conforme |
| US05-08 | US-05 | C60 : 32:14 sur la face A et 30:56 sur la face B ; puis 30:00 sur chaque face | Étape 1, face A affichée | « Ta liste dépasse la cassette de 3:10. », quelle que soit la face affichée ; rien quand la liste remplit tout juste la cassette | Conforme |
| US05-09 | US-05 | Grand écran (D03) : 20:44 sur la face A, 25:08 sur la face B | Étape 1 | « Durée par face » à droite, avec les jauges des deux faces ; le rail des cinq étapes, « Liste des titres » en cours (`aria-current="step"`) ; « Curtis » mène à « Mes projets » ; la liste nommée « Titres de la face A » | Conforme |
| US06-01 | US-06 | — | Création d'un projet | Six blocs liés du modèle Sombre : au recto, le titre sur la façade et sur le dos, la durée de la face A, sa liste et les mentions ; au verso, la liste de la face B ; numérotés et empilés de 1 à 6, chacun sur un seul volet, à 3 mm des bords et des plis | Conforme |
| US06-02 | US-06 | Projet créé, son premier élément passé au rang 7 | Lecture du projet | Le titre imprimé, les mentions, le jeu typographique, les couleurs et les options de la liste ; les éléments du fond vers le dessus, leurs cotes en millimètres | Conforme |
| US06-03 | US-06 | — | Mise en page du texte d'un élément | La taille vient du cadre : sa hauteur partagée entre les lignes, réduite si une ligne dépasse sa largeur ; la durée d'un titre calée à droite ; aucune coupure automatique | Conforme |
| US06-04 | US-06 | Projet « Nuit blanche », 5 titres sur la face A | « Suivant » à l'étape 1, puis étape 2 | Le recto : le titre en capitales sur la façade et sur le dos, « 5 titres · 20:44 », « Face A » et ses titres numérotés à partir de 01 avec leur durée ; la liste de la face B au verso, absente ; « Retour » mène à l'étape 1 | Conforme |
| US06-05 | US-06 | Titre imprimé et mentions changés | Étape 2 | Les blocs liés suivent le projet, sans ressaisie | Conforme |
| US06-06 | US-06 | Polices encore en chargement | Étape 2 | Le texte attend les polices pour être mesuré juste | Conforme |
| US06-07 | US-06 | Projet « Nuit blanche » | `PATCH /projects/:id` : titre imprimé sur deux lignes et mentions, puis les deux options de la liste | Le projet rendu et la base suivent ; le titre du projet ne change pas ; seuls les réglages envoyés changent ; les espaces autour des textes sont ôtés ; des mentions vides, faites d'espaces ou effacées (null) n'en sont plus | Conforme |
| US06-08 | US-06 | — | Titre imprimé vide, fait d'espaces, de 101 caractères ou null ; mentions de 501 caractères ; option qui n'est pas un booléen ; réglage inconnu (`ownerId`) | 400, rien n'est enregistré ; un titre imprimé de 100 caractères et des mentions de 500 passent | Conforme |
| US06-09 | US-06 | Projet d'un autre utilisateur ; projet inconnu ; aucune session | Modification des réglages | 403, sans rien changer ; 404 ; 401 | Conforme |
| US06-10 | US-06 | Étape 2 | Titre imprimé « Nuit », retour à la ligne, « blanche », puis champ quitté ; mentions vidées | `PATCH /projects/:id` avec la version lue et le seul champ changé ; « Enregistré. » ; la J-card imprime le titre sur deux lignes, en façade et sur le dos, puis n'imprime plus de mentions ; un champ quitté sans changement n'envoie rien | Conforme |
| US06-11 | US-06 | Étape 2 | Titre imprimé vidé ; mentions de 501 caractères | « Le titre imprimé est obligatoire », « 500 caractères au plus », lus avec le champ ; rien ne part vers l'API | Conforme |
| US06-12 | US-06 | Réponse en attente, puis acceptée ; puis un refus (500), une version dépassée (412), une session expirée (401) | « Numéroter les titres » décochée à la souris ; « Afficher les durées » cochée au clavier (Espace) | La case suit le choix pendant l'envoi, puis la J-card l'applique ; sur un refus, un message et la case comme l'API la garde ; le projet relu ; l'invitation à se reconnecter | Conforme |
| US06-13 | US-06 | Projet de 3 volets | `PATCH /projects/:id` à 5 volets, puis à 3 | Les volets s'ajoutent au-dessus de la façade : les éléments de la J-card, au recto et au verso, descendent de 125,24 mm, puis retrouvent leur place au centième près ; les étiquettes ne bougent pas | Conforme |
| US06-14 | US-06 | Projet de 4 volets, un élément posé sur le volet intérieur | Passage à 3 volets | 409 ; rien n'est enregistré | Conforme |
| US06-15 | US-06 | — | U-card, puis rabat court ; insert, rabat ou nombre de volets inconnus (« ocard », « long », 6, « 4 », null) | Les éléments ne bougent pas ; 400 pour les valeurs inconnues, rien n'est enregistré | Conforme |
| US06-16 | US-06 | — | Volets et trous de chaque forme | J-card : 104 mm en 3 volets, 90,2 mm avec un rabat court, 167,4 mm en 4, 229,2 mm en 5, un pli entre deux volets ; U-card : un dos plein de 65 mm, 142,5 mm en 3 volets, 267,7 mm en 5, deux trous de Ø 12,7 mm à 34,9 mm du pli du dos et à 42,9 mm l'un de l'autre | Conforme |
| US06-17 | US-06 | Étape 2 | « 4 volets », « U-card », « Court » ; puis flèche droite au clavier sur le nombre de volets | `PATCH /projects/:id` avec la version lue ; l'aperçu à la nouvelle cote et sa légende ; en U-card, le dos plein et ses deux trous, l'avertissement des ergots, le rabat désactivé avec sa raison ; avec un rabat court, l'invitation à vérifier le boîtier ; la longueur dépliée sous chaque nombre de volets | Conforme |
| US06-18 | US-06 | Un volet à retirer porte un élément (409) | « 3 volets » | Le message le dit ; le nombre de volets reste celui enregistré | Conforme |
| US06-19 | US-06 | Projet de six éléments, empilés de 1 à 6 | `PATCH /projects/:id/elements/1` : cadre et rotation ; puis la rotation seule | Le cadre et la rotation enregistrés au centième ; seules les cotes envoyées changent ; le projet rendu, avec sa nouvelle version | Conforme |
| US06-20 | US-06 | Projet de six éléments, empilés de 1 à 6 | Élément 1 au rang 6, élément 6 au rang 1 ; suppression de l'élément 2 | Les autres se décalent d'un rang ; la pile reste 1, 2, 3… sans trou | Conforme |
| US06-21 | US-06 | — | Position négative ou nulle, taille nulle, rotation de 360° ou de −90°, trois décimales, plus de 9 999,99 mm, rang 0 ou 1,5, champ inconnu ; élément 99 ou rang 7 ; élément d'un autre utilisateur ; aucune session | 400, rien ne change ; 404 ; 403 ; 401 | Conforme |
| US06-22 | US-06 | Grand écran, étape 2 | Liste des éléments ; sélection d'une ligne, puis d'un clic sur l'aperçu | Les éléments du recto, du dessus vers le fond, nommés par leur donnée et leur volet (« Titre · Nuit blanche · Dos ») ; l'élément sélectionné (`aria-pressed`) est entouré sur l'aperçu, ses cotes s'affichent en millimètres | Conforme |
| US06-23 | US-06 | Élément sélectionné | X changé, puis champ quitté ; X illisible et largeur nulle ; quart de tour à droite, puis à gauche ; « Supprimer » ; nombre de volets changé | `PATCH /projects/:id/elements/:number` avec la version lue et la seule cote changée ; les messages d'erreur, lus avec les champs, rien n'est envoyé ; 90°, puis 0° ; `DELETE`, l'élément quitte la liste et un message reçoit le focus ; les cotes affichées suivent l'élément décalé | Conforme |
| US06-24 | US-06 | Étape 2 | Poignée d'un élément, au clavier : Espace, flèche haut, Espace ; puis un refus (500) | L'élément prend le rang de celui dont il prend la place, et la liste le montre à sa nouvelle place avant la réponse ; sur un refus, il revient à la sienne, avec un message | Conforme |
| US06-25 | US-06 | Téléphone | « Éléments », puis un élément de la liste | La liste s'ouvre ; l'élément s'ouvre dans une feuille basse (M06c), que « Terminé » ferme | Conforme |
| US06-26 | US-06 | Projet de six éléments | `POST /projects/:id/elements` : un texte, puis un bloc lié dont la donnée est déjà affichée | 201 ; l'élément posé au-dessus des autres (rang 7), avec le numéro qui suit le plus grand, où qu'il soit dans la pile | Conforme |
| US06-27 | US-06 | Un texte et un bloc lié | `PATCH` de leur contenu ; ajout d'une nature, d'une donnée, d'un texte, d'une pièce ou d'un cadre invalides | Le texte change ; le bloc lié refuse (400), son contenu suit le projet ; 400, rien n'est posé | Conforme |
| US06-28 | US-06 | Titre de la façade descendu à 60 mm ; éléments près d'un bord, d'un pli ou d'un trou de U-card, ou pivotés | Lecture du projet ; règles du domaine | L'API signale l'élément à cheval sur un pli et hors de sa zone sûre (3 mm), rotation comprise ; les éléments du modèle n'ont rien à signaler ; une étiquette n'a pas de pli | Conforme |
| US06-29 | US-06 | Étape 2 | « + Texte », puis « Texte libre » ou « Titre », en 3 puis en 4 volets ; contenu changé, puis vidé | L'élément se pose au milieu de la façade, au centième près, et se sélectionne ; `PATCH` du contenu ; « Le texte est obligatoire », rien n'est envoyé | Conforme |
| US06-30 | US-06 | Étape 2 | « Verso » | L'aperçu et la liste montrent le verso ; un ajout s'y pose | Conforme |
| US06-31 | US-06 | Un élément à cheval sur un pli ; un texte qui s'imprimerait en moins de 5 pt | Étape 2 | La ligne de l'élément le dit en mots (« à cheval sur un pli », « texte trop petit »), son panneau l'explique, l'aperçu l'entoure | Conforme |
| US06-32 | US-06 | Étape 2, projet en Sombre | « Blanc » dans « Jeu typographique » ; puis un refus (500) | `PATCH /projects/:id` avec le jeu, montré choisi pendant l'envoi ; la J-card s'écrit dans les polices de Blanc, en casse normale ; Vermillon écrit son titre seul en capitales ; sur un refus, le jeu reste Sombre, avec un message | Conforme |
| US06-33 | US-06 | Projet de l'utilisateur | `PATCH /projects/:id` : `typeSet` à `white` ; puis un jeu inconnu, en majuscule ou `null` | 200, le jeu enregistré ; 400, rien ne change | Conforme |
| US06-34 | US-06 | La durée de la face A dans un cadre de 2,85 mm | Étape 2, en Sombre puis en Vermillon | « texte trop petit » en Sombre (4,8 pt), rien en Vermillon (5,4 pt) : la mesure suit l'interligne du jeu | Conforme |
| US06-35 | US-06 | Étape 2 | Onglet « Fond », au clic puis au clavier (flèches, Début, Fin) | L'onglet s'ouvre et prend le focus, l'autre panneau est caché ; un seul onglet dans l'ordre de tabulation | Conforme |
| US06-36 | US-06 | Étape 2, onglet Fond, palette noire | « Jaune » ; puis un refus (500) | `PATCH /projects/:id` avec la palette du jaune (fond, texte, accent), montrée choisie pendant l'envoi ; la J-card prend le fond jaune ; sur un refus, « Noir » reste choisi, avec un message | Conforme |
| US06-37 | US-06 | Projet de l'utilisateur | `PATCH /projects/:id` : `colors` ; puis une palette incomplète, une couleur en minuscules, mal écrite ou inconnue, une palette qui n'est pas un objet ou `null` | 200, les trois couleurs enregistrées ; 400, rien ne change | Conforme |
| US06-38 | US-06 | Les cinq palettes de fond | Contraste calculé selon les WCAG 2.1 | Texte à 4,5:1 au moins sur chaque fond, accent à 3:1 au moins | Conforme |
| US06-39 | US-06 | Étape 2 | Vignette « Blanc » de « Repartir d'un modèle », puis « Repartir » ; « Annuler » ; un refus (500), puis la fenêtre rouverte | Une fenêtre demande confirmation ; `POST /projects/:id/template` avec la version lue ; la J-card prend la palette et le jeu de Blanc ; « Annuler » n'envoie rien ; sur un refus, la fenêtre le dit et la J-card ne change pas ; rouverte, elle a oublié l'échec | Conforme |
| US06-40 | US-06 | Projet de 4 volets, aux durées masquées, avec un texte au verso | `POST /projects/:id/template` : `white` ; puis un modèle inconnu ou absent, le projet d'un autre, une version dépassée | 200 : la palette, le jeu et les blocs de départ, sous le volet intérieur, le fond des étiquettes ; le texte est remplacé, la forme et les options restent ; 400, 403 et 412, rien ne change | Conforme |
| US06-41 | US-06 | Une face sans titre | Étape 2, verso | Sa liste n'imprime rien, pas même son nom ; sa ligne garde son nom, « Liste des titres · Face B » | Conforme |
| CONF-01 | US-03, US-05, US-06 | Projet de l'utilisateur | Lecture du projet, puis écriture sur sa liste, ses réglages ou ses éléments avec la version lue (If-Match) | La lecture donne la version dans l'en-tête ETag ; l'écriture passe et renvoie la nouvelle version | Conforme |
| CONF-02 | US-03, US-05, US-06 | Un autre appareil a enregistré le projet depuis la lecture | Écriture avec l'ancienne version | 412 ; rien n'est enregistré | Conforme |
| CONF-03 | US-03, US-05, US-06 | — | Écriture sans en-tête If-Match, puis avec une version mal formée | 428, puis 412 ; rien n'est enregistré | Conforme |
| CONF-04 | US-03, US-05, US-06 | Deux appareils à la même version | Deux écritures envoyées au même instant | Une seule passe, l'autre reçoit 412 | Conforme |
| LANG-01 | Toutes | Navigateur réglé en anglais | Visite de `/` | Redirection temporaire (307) vers `/en` | Conforme |
| LANG-02 | Toutes | Navigateur réglé en français, puis en allemand, langue que Curtis ne propose pas | Visite de `/` | Redirection temporaire vers `/fr` dans les deux cas | Conforme |
| LANG-03 | Toutes | Navigateur réglé en anglais | Visite de `/fr` | Aucune redirection : la langue de l'adresse l'emporte | Conforme |
| LANG-04 | Toutes | — | Page d'accueil avec les messages français, puis anglais | Nom de Curtis et slogan dans la langue de la page | Conforme |
| LANG-05 | Toutes | — | Comparaison des messages français et anglais | Chaque texte français a sa traduction anglaise | Conforme |
| API-01 | Toutes | — | Appel de `/api/auth/me` sur le domaine du front | Le proxy des langues le laisse passer : aucune redirection vers `/fr/api/…` | Conforme |
| A11Y-01 | Toutes | — | Lien d'évitement de la page d'accueil | Lien « Aller au contenu » vers `#main`, l'identifiant du contenu principal | Conforme |
| API-02 | Toutes | Adresse de l'API donnée par la variable `API_URL` | Appel de `/api/auth/me` sur le domaine du front | Relayé à l'adresse de l'API, sans le préfixe `/api` | Conforme |
| PREF-01 | Toutes | — | Bouton des préférences ; choix d'un réglage ; toucher sur le voile | Le bouton s'annonce « Préférences », suivi de la langue de la page, et ouvre la fenêtre « Préférences » ; elle reste ouverte pendant un choix et se ferme d'un toucher sur le voile | Conforme |
| PREF-02 | Toutes | Page « Mes projets » en français, puis en anglais | Section « Langue » du panneau | La langue en cours signalée ; un lien vers la même page dans l'autre langue (`/en/projects`, `hreflang`) | Conforme |
| PREF-03 | Toutes | Aucun thème enregistré, puis le thème sombre enregistré | Section « Thème » du panneau | « Système » coché, puis « Sombre » | Conforme |
| PREF-04 | Toutes | — | Choix du thème sombre, puis retour au thème du système | Le thème s'applique à la page (`data-theme`) et se garde sur l'appareil ; le retour au système efface les deux | Conforme |
| PREF-05 | Toutes | Thème sombre enregistré, système réglé en clair | Rechargement de la page | La page s'affiche d'emblée en sombre, sans passer par le clair | Conforme |
| PREF-06 | Toutes | — | Au clavier : Entrée sur le bouton, Tab, flèches, Échap | Le panneau s'ouvre ; le focus y reste, Tab en fait le tour ; les flèches changent de thème ; Échap le ferme et rend le focus au bouton | Conforme |

Les cas d'US-01 sont automatisés dans [`backend/test/register.e2e-spec.ts`](../backend/test/register.e2e-spec.ts), [`backend/test/confirm-email.e2e-spec.ts`](../backend/test/confirm-email.e2e-spec.ts) et [`backend/test/session.e2e-spec.ts`](../backend/test/session.e2e-spec.ts) (routes et base), [`backend/src/auth/register.dto.spec.ts`](../backend/src/auth/register.dto.spec.ts) (règles de saisie), [`backend/src/auth/secret-token.spec.ts`](../backend/src/auth/secret-token.spec.ts), [`backend/src/auth/account-token.spec.ts`](../backend/src/auth/account-token.spec.ts) et [`backend/src/auth/session.spec.ts`](../backend/src/auth/session.spec.ts) (jetons et sessions), [`backend/src/users/user.spec.ts`](../backend/src/users/user.spec.ts) et [`backend/src/users/interface-language.spec.ts`](../backend/src/users/interface-language.spec.ts) (comptes). Ses écrans le sont dans [`frontend/src/app/[locale]/(account)/signup/Signup.test.tsx`](../frontend/src/app/%5Blocale%5D/%28account%29/signup/Signup.test.tsx) (US01-25 à 29) et [`frontend/src/app/[locale]/(account)/confirm-email/ConfirmEmail.test.tsx`](../frontend/src/app/%5Blocale%5D/%28account%29/confirm-email/ConfirmEmail.test.tsx) (US01-30 à 32), la connexion dans [`frontend/src/app/[locale]/(account)/login/LoginForm.test.tsx`](../frontend/src/app/%5Blocale%5D/%28account%29/login/LoginForm.test.tsx) (US01-33 à 35), les liens entre ces écrans dans les trois fichiers (US01-36), et la déconnexion dans [`frontend/src/components/Preferences/PreferencesPanel.test.tsx`](../frontend/src/components/Preferences/PreferencesPanel.test.tsx) (US01-37 et 38).

Les cas SEC sont automatisés dans [`backend/test/origin.e2e-spec.ts`](../backend/test/origin.e2e-spec.ts).

Les cas PRJ sont automatisés dans [`backend/test/projects.e2e-spec.ts`](../backend/test/projects.e2e-spec.ts) ; l'appartenance d'un projet, son état (prêt ou brouillon) et les règles de sa liste des titres (US-03, US-05), dans les tests unitaires de [`backend/src/projects/project.spec.ts`](../backend/src/projects/project.spec.ts). L'écran « Mes projets » l'est dans [`frontend/src/app/[locale]/(app)/projects/Projects.test.tsx`](../frontend/src/app/%5Blocale%5D/%28app%29/projects/Projects.test.tsx) (PRJ-13 à 17 et PRJ-23) et [`frontend/src/app/[locale]/(app)/Sidebar.test.tsx`](../frontend/src/app/%5Blocale%5D/%28app%29/Sidebar.test.tsx) (PRJ-18), l'écran « Nouveau projet » dans [`frontend/src/app/[locale]/(app)/projects/new/NewProjectForm.test.tsx`](../frontend/src/app/%5Blocale%5D/%28app%29/projects/new/NewProjectForm.test.tsx) (PRJ-19 à 22) ; l'écriture des durées, dans [`frontend/src/lib/duration.test.ts`](../frontend/src/lib/duration.test.ts).

Les cas US03 et US05 sont automatisés dans [`backend/test/tracks.e2e-spec.ts`](../backend/test/tracks.e2e-spec.ts) (routes et base), avec les cas CONF ; l'écran de l'étape 1 dans [`frontend/src/app/[locale]/(editor)/projects/tracklist/Tracklist.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/tracklist/Tracklist.test.tsx) (US03-07 à 09, US05-04 et 05), l'ajout d'un titre dans [`AddTrackForm.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/tracklist/AddTrackForm.test.tsx) (US03-10 à 14, US05-06), sa modification et sa suppression dans [`TrackItem.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/tracklist/TrackItem.test.tsx) (US03-15 à 21), son déplacement dans [`SideTrackList.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/tracklist/SideTrackList.test.tsx) (US03-22 à 24 ; US03-25 se vérifie dans un navigateur, à la souris et au doigt), le changement de face dans `TrackItem.test.tsx` (US05-07), la liste trop longue et le grand écran dans `Tracklist.test.tsx` (US05-08 et 09 ; la mise en page des deux formats se vérifie dans un navigateur), le calcul de la jauge et du dépassement dans [`side-gauge.test.ts`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/tracklist/side-gauge.test.ts) et la lecture d'une durée dans [`frontend/src/lib/duration.test.ts`](../frontend/src/lib/duration.test.ts) ; la lecture de la version (CONF-01) aussi dans [`backend/test/projects.e2e-spec.ts`](../backend/test/projects.e2e-spec.ts).

Les cas US06 sont automatisés dans [`backend/test/projects.e2e-spec.ts`](../backend/test/projects.e2e-spec.ts) (US06-01, 02, 07 à 09, 13 à 15, 33, 37 et 40, routes et base, avec les cas CONF des réglages), [`backend/src/projects/new-project.spec.ts`](../backend/src/projects/new-project.spec.ts) (US06-01, la place des éléments), [`backend/src/projects/project.spec.ts`](../backend/src/projects/project.spec.ts) (US06-07, 13, 14 et 40, les règles des réglages, de la forme et du départ d'un modèle), [`backend/src/projects/templates.spec.ts`](../backend/src/projects/templates.spec.ts) (US06-40, les trois modèles), [`backend/src/projects/jcard-shape.spec.ts`](../backend/src/projects/jcard-shape.spec.ts) et [`backend/src/elements/element.spec.ts`](../backend/src/elements/element.spec.ts) (US06-13, les volets intérieurs, le déplacement d'un élément et la précision des cotes) ; les routes des éléments dans [`backend/test/elements.e2e-spec.ts`](../backend/test/elements.e2e-spec.ts) (US06-19 à 21, 26 et 27, avec leurs cas CONF), leurs règles dans `project.spec.ts` et `element.spec.ts` (US06-26 à 28) ; les alertes rendues par l'API dans `projects.e2e-spec.ts` (US06-28) ; l'étape 2 dans [`frontend/src/app/[locale]/(editor)/projects/jcard/Jcard.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/Jcard.test.tsx) (US06-04 à 06), ses réglages dans [`JcardSettings.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/JcardSettings.test.tsx) (US06-10 à 12, 17, 18, 32, 35, 36 et 39), les palettes de fond dans [`palettes.test.ts`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/palettes.test.ts) (US06-38), les volets et les trous dans [`jcard-shape.test.ts`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/jcard-shape.test.ts) (US06-16, et le volet d'un élément pour US06-22), les éléments dans [`JcardElements.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/JcardElements.test.tsx) (US06-22 à 25), la composition dans [`JcardCompose.test.tsx`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/JcardCompose.test.tsx) (US06-29 à 31, 34 et 41), la taille d'un texte imprimé dans [`element-text.test.ts`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/element-text.test.ts) (US06-31, et les capitales de chaque jeu pour US06-32), la lecture d'une cote saisie dans [`element-frame.test.ts`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/element-frame.test.ts) (US06-23), la mise en page du texte dans [`jcard-layout.test.ts`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/jcard-layout.test.ts) (US06-03) et les lignes des blocs liés dans [`jcard-lines.test.ts`](../frontend/src/app/%5Blocale%5D/%28editor%29/projects/jcard/jcard-lines.test.ts) (US06-04, 05 et 41). Le dessin se vérifie dans un navigateur : jsdom ne sait ni mesurer un texte ni charger une police.

Les cas LANG et API-01 sont automatisés dans le front : [`frontend/src/proxy.test.ts`](../frontend/src/proxy.test.ts) (LANG-01 à 03, API-01), [`frontend/src/app/[locale]/page.test.tsx`](../frontend/src/app/%5Blocale%5D/page.test.tsx) (LANG-04) et [`frontend/src/i18n/messages.test.ts`](../frontend/src/i18n/messages.test.ts) (LANG-05).

Le cas A11Y-01 est automatisé dans [`frontend/src/components/SkipLink/SkipLink.test.tsx`](../frontend/src/components/SkipLink/SkipLink.test.tsx) (le lien) et [`frontend/src/app/[locale]/page.test.tsx`](../frontend/src/app/%5Blocale%5D/page.test.tsx) (sa cible).

Le cas API-02 est automatisé dans [`frontend/next.config.test.ts`](../frontend/next.config.test.ts).

Les cas PREF-01 à 04 sont automatisés dans [`frontend/src/components/Preferences/Preferences.test.tsx`](../frontend/src/components/Preferences/Preferences.test.tsx) (PREF-01) et [`frontend/src/components/Preferences/PreferencesPanel.test.tsx`](../frontend/src/components/Preferences/PreferencesPanel.test.tsx) (PREF-02 à 04). PREF-05 et 06 se vérifient dans un navigateur, jsdom n'affichant pas la page et ne sachant pas ouvrir une fenêtre modale : ils reviendront aux tests de bout en bout.

Les 40 cas de la base sont dans [`db/tests.sql`](../db/tests.sql) : chacun nomme la règle de gestion qu'il vérifie et, pour un refus, la contrainte attendue.

## 5. Campagnes et non-régression

- **Non-régression** : la CI rejoue toute la suite à chaque pull request.
- **Campagne de fin de sprint** : la suite complète, plus les vérifications manuelles du sprint ; le bilan est consigné ici.

| Sprint | Date | Cas joués | Réussis | Anomalies | Bilan |
|---|---|---|---|---|---|
