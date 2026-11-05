# SPECS — Curtis

> Spécifications de Curtis V1 : user stories, règles de composition et de mise en page, puis scénarios Gherkin (BDD, Behavior-Driven Development).

## 1. User stories

Chaque user story est suivie dans GitHub par une issue, avec ses critères d'acceptation ; les scénarios de la section 3 en décrivent le comportement observable.

- **US-01 — Création de compte.** En tant que créateur de mixtape, je veux créer un compte sur Curtis, afin de pouvoir sauvegarder et reprendre mes projets entre plusieurs sessions.
- **US-02 — Reprise d'un projet.** En tant qu'utilisateur connecté, je veux retrouver mes projets précédemment sauvegardés, afin de poursuivre un travail entamé sans repartir de zéro.
- **US-03 — Saisie manuelle de la liste des titres.** En tant que créateur de mixtape, je veux saisir manuellement les titres, artistes et durées de ma liste de titres, afin de la composer librement quand mes morceaux ne viennent pas d'un service en ligne.
- **US-04 — Import depuis Deezer.** En tant que créateur de mixtape, je veux importer une de mes playlists Deezer à partir de son URL, afin de ne pas ressaisir les morceaux d'une playlist que j'ai déjà constituée.
- **US-05 — Répartition Face A / Face B.** En tant que créateur de mixtape, je veux que Curtis répartisse automatiquement ma liste de titres sur les faces A et B selon le format de cassette choisi (C46, C60, C90) et que je puisse ensuite ajuster cette répartition avec une jauge de durée par face, afin de respecter la durée disponible sans calcul tout en gardant la main sur l'ordre final.
- **US-06 — Composition visuelle de la J-card.** En tant que créateur de mixtape, je veux composer visuellement la J-card de ma cassette (image de couverture, liste des titres, mentions), afin de donner une identité graphique cohérente à mon objet.
- **US-07 — Suggestion de palette de couleurs.** En tant que créateur de mixtape, je veux recevoir une suggestion de palette de couleurs cohérente avec ma liste de titres, afin d'avoir une base d'inspiration sans partir d'une page blanche.
- **US-08 — Proposition de titre de mixtape.** En tant que créateur de mixtape, je veux recevoir une proposition optionnelle de titre pour ma mixtape, afin d'être aidé quand l'inspiration manque sans me sentir contraint.
- **US-09 — Composition des étiquettes.** En tant que créateur de mixtape, je veux composer les deux étiquettes autocollantes des faces A et B, afin que l'objet soit identifiable sur chacune de ses faces une fois collé.
- **US-10 — Export PDF imprimable.** En tant que créateur de mixtape, je veux exporter ma J-card et mes étiquettes dans un PDF prêt à imprimer, avec traits de coupe et lignes de pliage, afin de produire l'objet chez moi ou chez un imprimeur.
- **US-11 — Optimisation A4.** En tant que créateur de mixtape, je veux que le PDF soit optimisé pour le format A4 avec un maximum d'exemplaires par feuille, afin d'économiser le papier et de limiter les chutes.
- **US-12 — Recommandations d'impression.** En tant que créateur de mixtape sans expérience graphique, je veux recevoir une recommandation de support et de grammage pour chaque pièce, afin de choisir le bon papier sans connaissances techniques préalables.
- **US-13 — Gestion du compte.** En tant qu'utilisateur connecté, je veux modifier mon nom, mon adresse e-mail, ma langue et mon mot de passe, ou supprimer mon compte, afin de garder la maîtrise de mes informations.
- **US-14 — Suppression d'un projet.** En tant qu'utilisateur connecté, je veux supprimer un projet dont je n'ai plus besoin, afin de garder une liste de projets à jour.

## 2. Règles de composition et de mise en page

Ces règles fixent les cotes de l'objet et les contraintes d'impression que les scénarios de la section 3 mettent en jeu. Le PRD décrit le parcours ; cette section en donne les valeurs.

### 2.1 Formats et cotes

- Formats cassette standards : **C46, C60, C90**.
- **J-card** : hauteur constante 101,5 mm, façade 65 mm, dos 12,5 mm, rabat arrière **26,5 mm en standard ou 12,7 mm en version courte**, soit **104 mm dépliée en 3 volets** (90,2 mm avec un rabat court) ; plis à 65 et 77,5 mm depuis le bord de la façade.
- **Nombre de volets : 3, 4 ou 5.** 104 mm dépliée en 3 volets, environ 168 mm en 4, environ 230 mm en 5 — au-delà de 3 volets, les fabricants ne publient que des ordres de grandeur, chaque panneau replié rétrécissant d'environ 1,6 mm pour que les plis s'emboîtent. Chaque volet supplémentaire ajoute une surface d'impression et contraint le grammage.
- **La feuille A4 fixe le maximum à 5 volets** — au-delà, la largeur dépliée plus le fond perdu dépasse 297 mm et il faudrait de l'A3. Curtis ne propose aucun autre format de feuille que l'A4.
- **Rabat court** : certains boîtiers Norelco ont un creux de rabat plus court. Curtis invite à vérifier le sien avant d'imprimer.
- **U-card** : 5 panneaux, environ 268 mm dépliée. Le panneau arrière devient plein, à la taille de la façade, et **percé de deux trous** de Ø 12,7 mm pour les axes du boîtier ; le design est alors visible des deux côtés à travers le boîtier transparent. Le modèle et les gabarits de découpe s'adaptent automatiquement. **Réservée aux boîtiers sans ergots** : Curtis le signale au moment du choix, les trous standard ne tombant pas en face sur un boîtier à ergots.
- **Étiquettes de face : 89 × 42 mm**, 12 par feuille A4 (2 × 6). **Coins arrondis** et **trous des moyeux** en option, avec une marge de sécurité de 3 mm entre tout texte et le bord d'un trou.
- **Fond perdu de 3 mm** sur tout le pourtour de chaque pièce ; le contenu est tenu à 3 mm des traits de coupe, des lignes de pli et du bord des trous.

### 2.2 Éléments de composition

- **Tout est élément.** Le modèle choisi (Sombre, Blanc ou Vermillon) pose un jeu d'éléments de départ — titre, liste des titres de chaque face, mentions, durée, image en façade — et l'utilisateur les déplace, les redimensionne, les fait **pivoter**, règle leur ordre d'empilement ou les supprime, exactement comme ceux qu'il ajoute lui-même, en nombre libre. Trois natures : les **blocs liés**, les **textes**, les **images**. Le modèle n'est qu'un point de départ : il n'est pas conservé, et repartir d'un autre modèle repose les éléments de départ, la palette et la typographie, après confirmation.
- Les **blocs liés** affichent une donnée du projet, titre, mentions, liste des titres ou durée d'une face : leur contenu suit la liste des titres et les réglages, sans ressaisie. Un même bloc peut être posé plusieurs fois.
- Les **images** viennent des **visuels personnels** de l'utilisateur (JPG ou PNG, 5 Mo maximum, 300 dpi conseillé, réutilisables d'un projet à l'autre) ou de la **bibliothèque commune** fournie avec Curtis (badges, motifs, formes). Une image peut être assombrie pour garder lisible ce qui est posé dessus ; une image de fond est une image posée au rang le plus bas, à la taille de la pièce.
- La typographie est un **jeu typographique** choisi pour tout le projet, parmi les trois de Curtis : proposé par le modèle, puis modifiable. Le fond est la couleur primaire de la palette.
- **Recto et verso** de la J-card se composent et se prévisualisent séparément.
- **Liste des titres** : numérotée ou non, avec ou sans durées, le choix vaut pour tous les blocs liste du projet.
- **Étiquettes : mêmes éléments que la J-card.** Au premier affichage, le modèle y pose le titre et la face en haut, la liste des titres de la face au centre, les mentions et la durée en pied ; les deux moyeux occupant une bande de l'étiquette, rien n'y est posé quand les trous sont activés. L'utilisateur reste libre de tout déplacer.
- **Couleur de fond de l'étiquette** — initialisée par le modèle, puis propre à chaque étiquette ; le bouton « Reprendre la couleur de la J-card » y recopie la couleur primaire du projet, sans lien persistant.

### 2.3 Export et repères

- **Pièces exportables**, au choix : J-card recto, J-card verso, étiquette A, étiquette B — pour ne réimprimer qu'une étiquette abîmée, par exemple.
- **Repères imprimés**, chacun au choix : traits de découpe, lignes de pliage, **repère de contrôle de 100 mm** dans la zone libre de chaque page, pour vérifier à la règle que l'impression est bien à l'échelle. Les trous des moyeux et les coins arrondis ne sont pas des repères : leur découpe est tracée dès que la forme les prévoit.

### 2.4 Mise en page A4

Le placement sur la feuille n'est pas un détail technique : il décide du papier consommé et de la réussite de l'impression. Curtis **propose** une mise en page à partir des choix de l'utilisateur, qui reste libre de la changer.

- **Même feuille pour tout** — en papier ordinaire pour les deux pièces, le choix le plus simple, Curtis les serre sur le **minimum de feuilles**, en tournant les pièces si cela fait gagner une feuille. C'est le cas le plus économe, et Curtis le signale comme tel ; les étiquettes se collent alors à la colle ou au double-face.
- **Supports différents** — dès que les supports diffèrent (cartonné épais pour la J-card, adhésif pour les étiquettes, par exemple), les pièces sont réparties par support : deux passages dans l'imprimante, jamais de feuille mixte.
- **Recto-verso par retournement** — une seule feuille, imprimée des deux côtés. Curtis n'y place les pièces que **symétriquement par rapport à l'axe de retournement**, pour que le verso tombe exactement sur le recto, et impose le repère de contrôle sur les deux faces. C'est le plus économe en papier, mais le calage dépend de l'imprimante.
- **Recto-verso en deux couches** — recto et verso imprimés sur deux feuilles, découpés puis collés dos à dos. Deux fois plus de papier, mais aucun risque de décalage, et cela reste la seule voie sur une imprimante sans passage manuel fiable.

Curtis annonce pour chaque option le nombre de feuilles, le nombre de passages et le risque de décalage, puis laisse choisir. Sur une même feuille, Curtis place le maximum d'exemplaires — 4 J-cards de 3 volets, 2 de 4 volets, 1 de 5 volets — et n'ajoute une page que si nécessaire, pour économiser le papier et limiter les chutes.

### 2.5 Supports et grammages

- À l'écran d'export, Curtis propose un support et un grammage pour chaque pièce. Le grammage de la J-card est contraint par le nombre de volets : 200 à 250 g/m² jusqu'à 4 volets, 200 g/m² au maximum à 5, parce que le boîtier n'offre que 14 mm intérieurs dont la cassette occupe 12,7 et que chaque pli ajoute de l'épaisseur.
- Trois supports pour la J-card : papier ordinaire (80 à 120 g/m², le plus simple, moins rigide), cartonné, papier photo ; trois pour les étiquettes : papier ordinaire à coller, vinyle adhésif, papier photo autocollant.
- **La finition mate ou brillante est un choix de l'utilisateur : Curtis ne la recommande pas.** Curtis ne cite jamais de marque ni de référence produit.

## 3. Scénarios Gherkin

Les scénarios suivants décrivent le comportement métier observable du parcours principal de Curtis V1. Ils sont écrits en mode déclaratif (le « quoi » du métier, pas le « comment » de l'interface).

```gherkin
Feature: Création d'une J-card de cassette prête à imprimer

  Scenario: Export d'une mixtape avec liste des titres saisie manuellement
    Given je suis un utilisateur connecté
    And j'ai créé un nouveau projet pour une cassette C60
    When je saisis manuellement une liste de dix morceaux avec leurs durées
    And je compose la J-card et les étiquettes Face A et Face B
    And je demande l'export
    Then je reçois un PDF prêt à imprimer avec traits de coupe et lignes de pliage
    And le PDF est optimisé pour le format A4

  Scenario: Import d'une playlist Deezer
    Given je suis un utilisateur connecté
    And j'ai créé un nouveau projet pour une cassette C90
    When je fournis l'URL d'une playlist Deezer publique
    Then Curtis importe les titres, artistes et durées de la playlist

  Scenario: Échec de l'import d'une playlist
    Given j'ai créé un nouveau projet
    When je fournis l'URL d'une playlist Deezer privée ou inexistante
    Then aucun morceau n'est importé
    And Curtis m'indique qu'il ne trouve aucune playlist publique à cette adresse
    And la saisie manuelle reste disponible

  Scenario: Répartition automatique Face A / Face B avec ajustement manuel
    Given mon projet contient une liste de titres (saisie manuellement ou importée)
    And j'ai choisi un format de cassette (C46, C60 ou C90)
    When la liste des titres est appliquée au projet
    Then Curtis répartit automatiquement les morceaux entre les Faces A et B selon la durée du format
    And une jauge de durée par face me permet d'ajuster manuellement la répartition

  Scenario: Suggestion de palette de couleurs cohérente avec la liste des titres
    Given j'ai une liste de titres composée pour mon projet
    When je demande à Curtis de me suggérer une palette de couleurs
    Then je reçois une palette analysée à partir de la liste des titres
    And je peux l'accepter, l'ajuster ou la refuser

  Scenario: Suggestion de titre à la demande
    Given je compose la J-card de mon projet
    When je demande à Curtis de suggérer un titre
    Then je reçois trois propositions de registres différents
    And je peux affiner la demande en une phrase et obtenir trois nouvelles propositions
    And je choisis d'utiliser l'une d'elles ou de les ignorer

  Scenario: Refus d'une suggestion IA
    Given Curtis m'a proposé un titre pour ma mixtape
    When je l'ignore
    Then la proposition n'est pas appliquée
    And mon titre initial est conservé inchangé

  Scenario: Imposition A4 à l'export
    Given mon projet contient une J-card composée et deux étiquettes
    When je demande l'export PDF
    Then Curtis place les pièces au mieux sur des feuilles A4 et n'ajoute une page que si nécessaire
    And la J-card et les étiquettes ne partagent pas la même feuille, puisque leurs supports diffèrent
    And le verso de la J-card se cale exactement sur son recto, pour une impression en retournant la feuille
    And chaque page porte, si je l'ai gardé, le repère de contrôle de 100 mm à mesurer à la règle

  Scenario: Choix des pièces à exporter
    Given ma J-card et mes étiquettes sont composées
    When je ne retiens que l'étiquette de la face A
    Then le PDF ne contient que cette pièce
    And le nombre de pages annoncé est mis à jour

  Scenario: Repères imprimés
    Given je suis à l'écran d'export
    When je retire les lignes de pliage des repères imprimés
    Then le PDF n'en porte plus
    And la découpe des trous et des coins arrondis reste tracée, parce qu'elle vient de la forme des étiquettes

  Scenario: Choix du nombre de volets de la J-card
    Given je compose la J-card de mon projet
    When je choisis 3, 4 ou 5 volets
    Then l'aperçu se redessine à la cote correspondante et les lignes de pli suivent
    And Curtis m'indique combien d'exemplaires tiennent sur une feuille A4
    And le grammage proposé s'adapte, parce que l'épaisseur des plis contraint le papier

  Scenario: Limite du nombre de volets imposée par la feuille A4
    Given je compose la J-card de mon projet
    When je cherche à dépasser 5 volets
    Then Curtis ne le propose pas
    And il m'explique qu'au-delà, la J-card dépliée et son fond perdu ne tiennent plus sur une A4

  Scenario: Choix du rabat arrière
    Given je compose la J-card de mon projet
    When je choisis un rabat court plutôt que le rabat standard
    Then l'aperçu et les lignes de pli se redessinent à la nouvelle cote
    And Curtis m'invite à vérifier le creux de rabat de mon boîtier avant d'imprimer

  Scenario: Passage en U-card
    Given je compose la J-card de mon projet
    When je choisis la variante U-card
    Then le panneau arrière devient plein, à la taille de la façade, et reçoit les deux trous des axes
    And le modèle et les gabarits de découpe s'adaptent sans que je refasse ma composition
    And Curtis m'avertit que la U-card ne convient qu'aux boîtiers sans ergots

  Scenario: Ajout libre d'un élément sur un panneau
    Given je compose un panneau de ma J-card
    When j'ajoute un texte ou une image
    Then je peux le déplacer, le redimensionner, le faire pivoter et régler son ordre d'empilement
    And Curtis m'avertit si l'élément déborde de son panneau ou franchit une ligne de pli

  Scenario: Déplacement d'un bloc lié posé par le modèle
    Given le modèle a posé le titre et la liste des titres sur ma J-card
    When je déplace le titre et je fais pivoter la liste
    Then leur position et leur rotation sont conservées
    And leur contenu reste celui du projet et suit mes modifications de titre ou de morceaux

  Scenario: Composition du verso de la J-card
    Given je compose la J-card de mon projet
    When je passe à la composition du verso
    Then je compose l'intérieur avec les mêmes outils que le recto
    And le recto reste inchangé

  Scenario: Organisation de l'étiquette avec les trous activés
    Given je compose l'étiquette d'une face avec les trous des moyeux activés
    When le modèle pose les éléments de départ
    Then le titre et la face sont en haut, les mentions et la durée en pied
    And aucun élément n'occupe la bande centrale des moyeux
    And je reste libre de déplacer les éléments hors de cette organisation

  Scenario: Mise en page économe sur une feuille commune
    Given j'ai choisi le papier ordinaire pour la J-card et pour les étiquettes
    When Curtis propose la mise en page
    Then il serre les pièces sur le minimum de feuilles, quitte à les tourner
    And il m'indique le papier économisé par rapport à un placement pièce par pièce

  Scenario: Mise en page quand les supports diffèrent
    Given ma J-card s'imprime sur du cartonné et mes étiquettes sur de l'adhésif
    When Curtis propose la mise en page
    Then les pièces sont réparties par support, sans jamais mélanger deux supports sur une feuille
    And Curtis m'annonce le nombre de passages dans l'imprimante

  Scenario: Choix entre retournement et deux couches pour le recto-verso
    Given ma J-card a un recto et un verso à imprimer
    When Curtis propose la mise en page
    Then il me propose l'impression par retournement de la feuille et l'impression en deux couches à coller
    And pour le retournement, il place les pièces symétriquement par rapport à l'axe de retournement et imprime le repère de contrôle sur les deux faces
    And il m'annonce pour chaque option le nombre de feuilles, le nombre de passages et le risque de décalage

  Scenario: Composition libre d'une étiquette
    Given je compose l'étiquette d'une face
    When je remplace la liste des titres par une image de fond et un texte
    Then l'étiquette n'affiche plus que ce que j'y ai posé
    And je dispose des mêmes outils que sur la J-card : ajout, déplacement, redimensionnement, rotation, ordre d'empilement

  Scenario: Forme de l'étiquette
    Given je compose l'étiquette d'une face
    When j'active les coins arrondis et les trous des moyeux
    Then l'aperçu et le tracé de découpe suivent cette forme
    And Curtis m'avertit si du texte passe à moins de 3 mm du bord d'un trou

  Scenario: Choix du papier, par pièce
    Given je suis à l'écran d'export
    When je choisis le support et la finition
    Then je les choisis séparément pour la J-card et pour les étiquettes
    And le papier ordinaire est proposé pour les deux pièces, le cartonné et le papier photo pour la J-card, le vinyle et le papier photo autocollants pour les étiquettes
    And la finition mate ou brillante m'est proposée sans recommandation
    And aucune marque ni référence produit ne m'est présentée

  Scenario: Import d'une image personnelle
    Given je compose la J-card de mon projet
    When je dépose une image au format JPG ou PNG de moins de 5 Mo
    Then l'image rejoint mes visuels et se pose sur la J-card comme un élément que je déplace et redimensionne
    And Curtis m'avertit si sa définition est insuffisante pour une impression à 300 dpi
    And je peux l'assombrir pour que le titre reste lisible par-dessus

  Scenario: Refus d'une image trop lourde ou de format non pris en charge
    Given je compose la J-card de mon projet
    When je dépose un fichier de plus de 5 Mo ou dans un format non pris en charge
    Then l'image n'est pas appliquée
    And Curtis m'indique la limite et les formats acceptés
    And la composition reste inchangée

  Scenario: Réutilisation d'un visuel déjà déposé
    Given j'ai déjà déposé un visuel sur un précédent projet
    When je compose la J-card d'un nouveau projet
    Then je peux poser ce visuel sans le déposer à nouveau
    And il reste accessible à moi seul

  Scenario: Badge de la bibliothèque commune
    Given je compose une étiquette
    When je choisis un badge dans la bibliothèque commune
    Then il se pose comme une image que je déplace et redimensionne
    And il est disponible pour tous les utilisateurs sans dépôt

  Scenario: Choix de la langue d'interface
    Given je suis un utilisateur connecté
    When je choisis l'anglais comme langue d'interface
    Then l'interface et les communications qui me sont adressées passent en anglais
    And je retrouve ce choix lors de ma prochaine connexion, depuis n'importe quel appareil
    And le contenu que j'ai saisi (titres, artistes, mentions) reste inchangé

  Scenario: Choix du thème d'affichage
    Given j'ouvre Curtis sur un appareil dont le système est en thème sombre
    When je n'ai exprimé aucune préférence de thème
    Then Curtis s'affiche en thème sombre
    And l'aperçu de la J-card conserve les couleurs de l'objet imprimé

  Scenario: Projet prêt et retéléchargement
    Given mon projet a déjà un export
    When j'ouvre Mes projets
    Then il est marqué prêt et le filtre « Prêtes » le retient
    And je retélécharge son dernier PDF sans le regénérer

  Scenario: Voir un exemple sans compte
    Given je découvre Curtis sans être connecté
    When je choisis « Voir un exemple »
    Then j'ouvre le projet témoin à l'étape J-card, en lecture seule

  Scenario: Sauvegarde automatique
    Given je modifie mon projet à n'importe quelle étape
    When je quitte l'éditeur sans action d'enregistrement
    Then mes modifications sont conservées

  Scenario: Projet modifié sur un autre appareil
    Given mon projet est ouvert sur mon téléphone et sur mon ordinateur
    And je viens de le modifier sur mon ordinateur
    When je le modifie sur mon téléphone
    Then cette modification n'est pas enregistrée
    And Curtis m'indique que le projet a changé sur un autre appareil
    And il m'affiche la dernière version enregistrée

  Scenario: Reprise d'un projet sauvegardé
    Given j'ai déjà un projet en cours sauvegardé sur mon compte
    When je me connecte sur Curtis
    Then je retrouve mon projet exactement dans l'état où je l'avais laissé
    And je peux reprendre l'édition sans étape intermédiaire

  Scenario: Suppression d'un projet
    Given j'ai plusieurs projets dans Mes projets
    When je supprime l'un d'eux et je confirme
    Then il disparaît de Mes projets avec ses exports
    And mes visuels restent disponibles pour mes autres projets

  Scenario: Modification du compte
    Given je suis un utilisateur connecté
    When je modifie mon nom, mon adresse e-mail ou mon mot de passe
    Then la modification est enregistrée
    And un changement d'adresse ne prend effet qu'après confirmation par un lien envoyé à la nouvelle adresse

  Scenario: Mot de passe oublié
    Given j'ai un compte mais j'ai oublié mon mot de passe
    When je demande à le réinitialiser depuis l'écran de connexion
    Then je reçois un lien par e-mail
    And je choisis un nouveau mot de passe d'au moins 12 caractères

  Scenario: Suppression du compte
    Given je suis un utilisateur connecté
    When je supprime mon compte et je confirme
    Then mon compte, mes projets, mes visuels et mes PDF sont effacés
    And je ne peux plus me connecter avec ce compte
```
