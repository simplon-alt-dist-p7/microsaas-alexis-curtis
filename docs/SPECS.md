# SPECS — Curtis

> Spécifications de Curtis V1 : user stories, puis règles de composition et de mise en page.

## 1. User stories

Chaque user story est suivie dans GitHub par une issue, avec ses critères d'acceptation.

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

Ces règles fixent les cotes de l'objet et les contraintes d'impression. Le PRD décrit le parcours ; cette section en donne les valeurs.

### 2.1 Formats et cotes

- Formats cassette standards : **C46, C60, C90**.
- **J-card** : hauteur constante 101,5 mm, façade 65 mm, dos 12,5 mm, rabat arrière **26,5 mm en standard ou 12,7 mm en version courte**, soit **104 mm dépliée en 3 volets** (90,2 mm avec un rabat court) ; plis à 65 et 77,5 mm depuis le bord de la façade.
- **Nombre de volets : 3, 4 ou 5.** 104 mm dépliée en 3 volets, 167,4 mm en 4, 229,2 mm en 5 : les volets ajoutés prolongent la façade par son bord libre et se replient derrière elle, chacun 1/16" (1,6 mm) plus étroit que le précédent pour que les plis s'emboîtent. Les fabricants européens ne publient que le total en 3 volets ; au-delà, Curtis applique cette règle des gabarits américains à la façade de 65 mm. Chaque volet supplémentaire ajoute une surface d'impression et contraint le grammage.
- **La feuille A4 fixe le maximum à 5 volets** — au-delà, la largeur dépliée plus le fond perdu dépasse 297 mm et il faudrait de l'A3. Curtis ne propose aucun autre format de feuille que l'A4.
- **Rabat court** : certains boîtiers Norelco ont un creux de rabat plus court. Curtis invite à vérifier le sien avant d'imprimer.
- **U-card** : le rabat laisse place à un dos plein, à la taille de la façade, **percé de deux trous** de Ø 12,7 mm pour les axes du boîtier, à 34,9 mm du pli du dos et à 42,9 mm l'un de l'autre (gabarit NAC) ; le design est alors visible des deux côtés à travers le boîtier transparent. Elle prend 3, 4 ou 5 volets, comme la J-card : 142,5 mm dépliée en 3 volets, 267,7 mm en 5. Le modèle et les gabarits de découpe s'adaptent automatiquement. **Réservée aux boîtiers sans ergots** : Curtis le signale au moment du choix, les trous standard ne tombant pas en face sur un boîtier à ergots.
- **Étiquettes de face : deux gabarits**, au choix pour chaque étiquette, aux coins toujours arrondis. **Fenêtre arrondie** (gabarit CL4RC) : étiquette de 88,9 × 40,92 mm aux coins de 1,59 mm, fenêtre ovale de 58,1 × 16,1 mm aux bouts en demi-ellipse, de 15,3 à 31,4 mm du haut. **Fenêtre rectangulaire** (gabarit CL-SQ) : étiquette de 88,56 × 40,25 mm aux coins de 1,03 mm, fenêtre de 61,35 × 15,67 mm aux coins de 1,03 mm, de 15,21 à 30,88 mm du haut. La fenêtre, centrée sur la largeur et découpée, laisse voir la bande à travers celle de la cassette. Une feuille A4 en tient 6, chacune avec son fond perdu et ses repères (§ 2.4).
- **Fond perdu de 3 mm** sur tout le pourtour de chaque pièce ; le contenu est tenu à 3 mm des traits de coupe, des lignes de pli, du bord des trous et de la fenêtre des étiquettes.

### 2.2 Éléments de composition

- **Tout est élément.** Le modèle choisi (Sombre, Blanc ou Vermillon) pose un jeu d'éléments de départ — titre, liste des titres de chaque face, mentions, durée, image en façade — et l'utilisateur les déplace, les redimensionne, les fait **pivoter**, règle leur ordre d'empilement ou les supprime, exactement comme ceux qu'il ajoute lui-même, en nombre libre. Trois natures : les **blocs liés**, les **textes**, les **images**. Le modèle n'est qu'un point de départ : il n'est pas conservé. Les trois modèles posent les mêmes éléments de départ et diffèrent par leur palette et leur jeu typographique. Repartir d'un modèle, après confirmation, remplace toute la composition de la J-card, recto et verso, par ses éléments de départ, et repose sa palette, sa typographie et le fond des étiquettes ; la forme de la J-card et les options de la liste restent. Sur la façade, l'image de départ est le grain de la bibliothèque commune, assombri, à la taille de la façade, avec une barre d'accent au-dessus du titre. Un nouveau projet part du modèle Sombre : J-card de 3 volets à rabat standard, liste numérotée avec les durées, étiquettes A et B au fond de la J-card, à fenêtre arrondie ; le titre imprimé reprend le titre du projet.
- Les **blocs liés** affichent une donnée du projet, titre, mentions, liste des titres ou durée d'une face : leur contenu suit la liste des titres et les réglages, sans ressaisie. Un même bloc peut être posé plusieurs fois.
- Les **images** viennent des **visuels personnels** de l'utilisateur (JPG ou PNG, 5 Mo maximum, 300 dpi conseillé, réutilisables d'un projet à l'autre) ou de la **bibliothèque commune** fournie avec Curtis (badges, motifs, formes). Un dessin de la bibliothèque est d'une seule couleur, prise dans la palette du projet : l'accent pour une forme ou un badge, la couleur du texte pour un motif ; il suit ainsi la palette quand elle change. Une image peut être assombrie pour garder lisible ce qui est posé dessus ; une image de fond est une image posée au rang le plus bas, à la taille de la pièce.
- La typographie est un **jeu typographique** choisi pour tout le projet, parmi les trois de Curtis : proposé par le modèle, puis modifiable. Chacun associe une police de titre et une police de texte, sous licence libre (OFL) : **Sombre**, Inter ExtraBold et JetBrains Mono, tout en capitales ; **Blanc**, Instrument Sans SemiBold et IBM Plex Mono, en casse normale ; **Vermillon**, Anton en capitales et Courier Prime. Le fond est la couleur primaire de la palette : cinq couleurs de fond sont proposées, et chacune pose une palette entière, dont le texte et l'accent restent lisibles sur ce fond (texte à 4,5:1 au moins).
- **Recto et verso** de la J-card se composent et se prévisualisent séparément.
- **Alertes** : un texte ou un bloc lié à cheval sur un pli ou sur la fenêtre d'une étiquette, ou à moins de 3 mm d'un bord, d'un pli, d'un trou ou de cette fenêtre, est signalé, rotation comprise ; une image peut aller jusqu'aux bords et franchir un pli ou la fenêtre, comme une image de fond ; un visuel déposé qui s'imprimerait sous 300 dpi l'est aussi ; un texte qui s'imprimerait en moins de 5 pt (1,8 mm), le minimum des petites mentions, aussi.
- **Liste des titres** : numérotée ou non, avec ou sans durées, le choix vaut pour tous les blocs liste du projet. La liste d'une face sans titre n'imprime rien.
- **Étiquettes : mêmes éléments que la J-card.** Au premier affichage, le modèle y pose le titre au-dessus de la fenêtre, le badge de la face à sa gauche, les mentions et la durée de la face en pied ; la fenêtre occupant le centre, la liste des titres n'y est pas posée. Ces éléments sont placés pour la fenêtre arrondie, celle d'un nouveau projet. L'utilisateur reste libre de tout déplacer ; changer de fenêtre ne déplace rien, et les alertes signalent ce que la nouvelle fenêtre rapproche d'un bord.
- **Couleur de fond de l'étiquette** — initialisée par le modèle, puis propre à chaque étiquette ; le bouton « Même couleur que la J-card » y recopie la couleur primaire du projet, sans lien persistant. Comme sur la J-card, l'étiquette prend l'une des cinq couleurs de fond, qui pose le texte et l'accent qui s'y lisent : seule la couleur de fond est enregistrée, le texte et l'accent s'en déduisent.

### 2.3 Export et repères

- **Pièces exportables**, au choix : J-card recto, J-card verso, étiquette A, étiquette B — pour ne réimprimer qu'une étiquette abîmée, par exemple.
- **Repères imprimés**, chacun au choix : traits de découpe, lignes de pliage, **repère de contrôle de 100 mm** dans la zone libre de chaque page, pour vérifier à la règle que l'impression est bien à l'échelle. Les traits de découpe prolongent les bords de chaque pièce à ses quatre coins, les lignes de pliage prolongent les plis de la J-card de part et d'autre, en tirets : les uns et les autres restent en dehors du fond perdu, sans rien imprimer sur la pièce. Les trous de la U-card, les coins arrondis et la fenêtre des étiquettes ne sont pas des repères : leur découpe est tracée dès que la forme les prévoit, d'un filet de la couleur du texte de la pièce, qui se lit sur son fond.

### 2.4 Mise en page A4

Le placement sur la feuille n'est pas un détail technique : il décide du papier consommé et de la réussite de l'impression. Curtis **propose** une mise en page à partir des choix de l'utilisateur, qui reste libre de la changer.

- **Même feuille pour tout** — en papier ordinaire pour les deux pièces, le choix le plus simple, Curtis propose de les serrer sur ce support commun, sur le **minimum de feuilles**, en tournant les pièces si cela fait gagner une feuille. C'est le cas le plus économe, et Curtis le signale comme tel ; les étiquettes se collent alors à la colle ou au double-face.
- **Supports différents** — dès que les supports diffèrent (cartonné épais pour la J-card, adhésif pour les étiquettes, par exemple), les pièces sont réparties par support : deux passages dans l'imprimante, jamais de feuille mixte.
- **Recto-verso par retournement** — une seule feuille, imprimée des deux côtés. Curtis n'y place les pièces que **symétriquement par rapport à l'axe de retournement**, pour que le verso tombe exactement sur le recto, et impose le repère de contrôle sur les deux faces. C'est le plus économe en papier, mais le calage dépend de l'imprimante.
- **Recto-verso en deux couches** — recto et verso imprimés sur deux feuilles, découpés puis collés dos à dos. Deux fois plus de papier, mais aucun risque de décalage, et cela reste la seule voie sur une imprimante sans passage manuel fiable.

Curtis annonce pour chaque option le nombre de feuilles, le nombre de passages et le risque de décalage, puis laisse choisir.

- **Exemplaires** — l'utilisateur choisit le nombre d'exemplaires de chaque pièce, de 1 à 12 ; chacun garde son fond perdu et ses repères. Curtis pose les pièces dans l'ordre choisi, essaie de les mettre debout ou couchées, et garde la disposition qui prend le moins de feuilles : une A4 tient 2 J-cards de 3 ou 4 volets (couchées en 4 volets), 1 de 5 volets, 2 U-cards de 3 volets (couchées), 1 de 4 ou 5 volets, et 6 étiquettes.
- **Verso par retournement** — chaque verso s'imprime au dos de son recto, à la place symétrique ; un recto ou un verso de plus s'imprime seul, sur la face d'une feuille. On retourne la feuille sur son grand côté.
- **Passages** — un passage dans l'imprimante par support, et un de plus pour le dos des feuilles retournées. Le repère de contrôle se pose dans la place libre de chaque face imprimée : en bas, ou le long du bord droit.

### 2.5 Supports et grammages

- À l'écran d'export, Curtis propose un support et un grammage pour chaque pièce : le cartonné pour la J-card, le vinyle adhésif pour les étiquettes. Le grammage de la J-card est contraint par le nombre de volets : 200 à 250 g/m² jusqu'à 4 volets, 200 g/m² au maximum à 5, parce que le boîtier n'offre que 14 mm intérieurs dont la cassette occupe 12,7 et que chaque pli ajoute de l'épaisseur.
- Trois supports pour la J-card : papier ordinaire (80 à 120 g/m², le plus simple, moins rigide), cartonné, papier photo (180 à 230 g/m²) ; trois pour les étiquettes : papier ordinaire à coller, vinyle adhésif, papier photo autocollant.
- **La finition mate ou brillante est un choix de l'utilisateur : Curtis ne la recommande pas.** Curtis ne cite jamais de marque ni de référence produit.
