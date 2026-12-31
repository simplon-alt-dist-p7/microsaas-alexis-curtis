# DESIGN — Curtis

> Maquette de Curtis V1 : écrans, enchaînement et accessibilité.

**Maquette Figma** — [Curtis, maquette V1](https://www.figma.com/design/iqR7UtRxSqbWJTzMIxK4LD) · 32 écrans (21 mobile 390 × 980, 11 desktop 1440 × 1024), prototype cliquable. L'enchaînement des écrans est formalisé par un diagramme d'états-transitions UML : [`diagrams/screen-flow.png`](./diagrams/screen-flow.png). Les préférences (`M11`), qui s'ouvrent depuis la barre de n'importe quel écran sans en changer, n'y figurent pas. Chaque écran existe à trois niveaux de finition, du plus abstrait au plus fini : zoning (gabarits), wireframe, maquette.

## 1. Accessibilité

L'accessibilité est le motif premier du thème sombre, et elle est vérifiée par calcul, pas à l'œil. Toutes les valeurs ci-dessous ont été mesurées sur les 32 écrans.

Ce chapitre porte les **valeurs** ; les moyens techniques de les tenir en production (sémantique, clavier, tests automatisés) sont dans [`ARCHITECTURE.md`](./ARCHITECTURE.md) § 7. Cible commune : **WCAG 2.1 niveau AA**.

### 1.1 Contrastes (WCAG 2.1)

| Paire | Clair | Sombre | Seuil |
|---|---|---|---|
| Texte principal sur le fond | 16,24:1 | 16,47:1 | 4,5 (AA) |
| Texte secondaire sur le fond | 8,90:1 | 10,93:1 | 4,5 |
| Texte atténué sur le fond | 5,03:1 | 6,32:1 | 4,5 |
| Texte d'accent sur le fond | 6,10:1 | 15,41:1 | 4,5 |
| Texte sur le bouton moutarde | 14,18:1 | 14,18:1 | 4,5 |
| Filets sur les surfaces | 3,04 → 3,53:1 | 3,01 → 3,77:1 | 3,0 (1.4.11) |

**État vérifié : 0 échec de contraste sur les 32 écrans**, texte et éléments non textuels compris.

Deux valeurs sont fixées par le calcul plutôt qu'à l'œil :

- le gris `#706C56` des textes atténués et des contours (artistes, métadonnées) est assez foncé pour tenir 4,5:1 sur le fond (5,03:1 mesuré) ;
- le gris `#888571` des filets, qui structurent l'interface, tient le seuil de 3,0:1 des éléments non textuels (3,01:1 au plus faible).

### 1.2 Cibles tactiles

Tout élément interactif mesure au moins 44 × 44 px sur mobile. La case à cocher fait 24 px de côté, mais sa rangée entière (`OptionRow`, 48 px) est la cible. La poignée de réordonnancement occupe 44 × 44 px pour un glyphe de 12 px : la zone est agrandie, pas le dessin.

### 1.3 L'information n'est jamais portée par la seule couleur

- L'étape active du fil d'étapes est marquée par un indicateur **présent ou absent**, pas par une nuance.
- La jauge de durée double son état d'un message écrit (« Il reste 9:16 sur cette face », « Dépassement de 2:14 »), et sa piste porte un filet pour que le remplissage moutarde ne flotte pas.
- Les cases cochées portent une coche dessinée, pas seulement un aplat.

### 1.4 Focus et clavier

Les boutons ont un état focus : un anneau net de 3 px. L'ordre de tabulation et le piège de focus des superpositions relèvent de l'intégration : la maquette pose l'apparence, pas le comportement.

### 1.5 Thème

Trois valeurs : clair, sombre, ou réglage du système — cette dernière étant la valeur par défaut. La préférence est conservée sur le terminal, pas sur le compte : elle n'a pas de sens hors du poste consulté. Le thème sombre passe AA ou AAA sur toutes les paires mesurées.

Sur écran OLED, il réduit la consommation d'affichage ; ce gain étant nul sur un écran LCD, **il n'est pas revendiqué comme levier d'éco-conception** — l'argument retenu est l'accessibilité et le confort en usage prolongé.

### 1.6 Langue

L'interface existe en français et en anglais ; la langue est un réglage du compte (`interface_language`). Le contenu créé par l'utilisateur n'est jamais traduit. Mesure faite sur l'écran témoin `D09` : **l'anglais est globalement plus court que le français** — concevoir en français est donc le cas défavorable, et une maquette française qui tient garantit que l'anglais tient.

## 2. Écrans

**Deux formats, le mobile en premier.** La liste des titres naît le plus souvent sur le téléphone, là où se trouve la playlist : c'est là que le projet démarre. Le compte et la sauvegarde automatique permettent de le reprendre sur un ordinateur pour la composition fine, puis de l'imprimer depuis l'un ou l'autre, une imprimante domestique se pilotant depuis le téléphone en Wi-Fi. Concevoir d'abord pour 390 px impose aussi la contrainte la plus forte à chaque écran : ce qui tient sur mobile tient sur desktop, l'inverse n'est pas vrai.

**Mobile (390 × 980)** — `M01` Accueil · `M02` Connexion (`M02a` création de compte, `M02b` e-mail envoyé, `M02c` mot de passe oublié, `M02d` nouveau mot de passe) · `M03` Mes projets (`M03a` vide) · `M04` Nouveau projet · `M05` à `M09` Étapes 1 à 5 (`M05a` saisie manuelle, `M05b` échec d'import, `M06a` fond, `M06b` suggestion IA, `M06c` élément sélectionné) · `M10` Terminé · `M11` Préférences. La maquette montre le contenu, pas le viewport : l'accueil fait 1 058 px de haut, l'étape 2 1 579 px et l'export 1 794 px, parce qu'ils portent le plus de contenu.

**Desktop (1440 × 1024)** — `D01` Accueil · `D02` Mes projets · `D03` à `D07` Étapes 1 à 5 · `D08` Terminé · `D04a` Fond et image, plus deux écrans témoins : `D04b` en thème sombre et `D04c` en anglais. Les quatre écrans de l'étape 2 font 1 400 px de haut.

Gabarit desktop : barre de 72 px (projet · fil d'étapes · préférences · « Suivant », jusqu'à l'étape 4) puis corps à trois colonnes (contenu 300 px / objet / réglages 320 px). La colonne de gauche porte la liste des éléments et les propriétés de l'élément sélectionné ; la colonne de droite, les réglages de l'objet. Sur mobile, le parcours reste linéaire, avec une barre de projet permettant de sortir du tunnel à toute étape ; les propriétés d'un élément s'ouvrent dans une feuille basse.

**Sauvegarde automatique.** Aucun bouton « Enregistrer », sur aucun format : le projet est sauvegardé à chaque modification, et l'utilisateur le retrouve dans l'état exact où il l'a laissé.

**Ce que les deux formats partagent, écran par écran** :

- Accueil : le slogan, les deux actions, le visuel, puis « Comment ça marche » avec les cinq étapes décrites.
- Mes projets : les filtres Toutes / Brouillons / Prêtes et les cartes de projet.
- Étape 2 : la J-card dépliée en aperçu, la bascule recto / verso, les outils « + Texte » et « + Image » (mes visuels ou la bibliothèque commune de badges et motifs), les champs titre imprimé et mentions, les onglets Modèle / Fond, l'insert, le rabat, les volets, les trois modèles en vignettes (**Sombre**, **Blanc**, **Vermillon**, noms non traduits), les options de la liste (numéros, durées) et le bouton « Suggérer un titre ». La liste des éléments nomme chaque bloc lié par sa donnée (Titre, Liste des titres face A, Mentions, Durée) et chaque élément libre par sa nature (Texte, Image). La suggestion de titre propose trois titres, un champ d'affinage et les actions Ignorer / Utiliser ce titre ; elle s'affiche dans le panneau sur desktop, dans une feuille sur mobile. L'onglet Fond porte la couleur et le bouton « Suggérer une palette » ; une image de fond est un élément image posé au rang le plus bas, avec son option d'assombrissement. L'onglet Modèle porte les trois vignettes, qui servent à repartir d'un modèle après confirmation, et le choix du jeu typographique parmi les trois de Curtis ; pas d'onglet Typo séparé.
- Étapes 3 et 4 : la même étiquette en aperçu, les mêmes outils que la J-card, et les options à plat (fenêtre arrondie ou rectangulaire, couleur de fond avec le bouton « Même couleur que la J-card », options de la liste, communes au projet). Le titre de l'étiquette est un bloc lié, pas un champ.
- Étape 5 : les pièces à exporter et le nombre d'exemplaires de chacune, le support en trois choix par pièce (ordinaire, cartonné ou photo pour la J-card, avec le grammage conseillé ; ordinaire, vinyle ou photo pour les étiquettes) et sa finition, les trois repères imprimés (découpe, pliage, contrôle 100 mm), les pages du PDF en vignettes, chacune avec ses pièces et son papier, la mise en page (serrer sur un papier commun, possible seulement en papier ordinaire pour les deux pièces, ou répartir par support) et la manière d'obtenir le verso (retourner ou deux couches), chaque option avec ses feuilles, ses passages et son risque de décalage, puis le résumé « Ce que tu vas obtenir » : les pages A4 et les supports, le poids du fichier n'étant connu qu'une fois le PDF créé. « Générer le PDF » se place au bas des choix plutôt que dans la barre : le bouton y montre son état (inactif sans pièce, génération en cours) et son message d'échec juste dessous. Sur desktop, le récapitulatif rappelle aussi le projet, son format et la durée de chaque face.
- Mes projets : cartes datées, badge Prêt / Brouillon ; une carte prête ouvre l'écran Terminé, un brouillon l'étape 1. « Voir un exemple » ouvre l'étape J-card du projet témoin.
- Terminé : les pages du PDF en aperçu (le même dessin qu'à l'étape 5), le nom du fichier avec ses pages et son format, le lien de téléchargement, valable cinq minutes, et les consignes avant d'imprimer, qui suivent l'export : l'impression à 100 %, le papier et la finition de chaque pièce, le retournement de la feuille quand un dos s'imprime, puis la coupe et le pli. La finition ne change pas le PDF : son rappel dit quel papier charger.
