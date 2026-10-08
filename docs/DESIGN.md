# DESIGN — Curtis

> Charte, design tokens et maquette de Curtis V1.

**Maquette Figma** — [Curtis, maquette V1](https://www.figma.com/design/iqR7UtRxSqbWJTzMIxK4LD) · 28 écrans (17 mobile 390 × 980, 11 desktop 1440 × 1024), 15 composants, 115 variables, prototype cliquable. L'enchaînement des écrans est formalisé dans [`diagrams/screen-flow.png`](./diagrams/screen-flow.png). Chaque écran existe à trois niveaux de finition, du plus abstrait au plus fini : zoning (gabarits), wireframe, maquette.

## 1. Direction artistique

Deux références, deux rôles distincts :

- **Peter Saville / Factory Records** pour les gabarits de J-card et d'étiquettes — composition typographique affirmée, aplats francs, mention technique assumée comme motif graphique (`C60 · TYPE I · DOLBY B`).
- **Dieter Rams / Vitsœ** pour l'interface — l'outil s'efface derrière l'objet en cours de fabrication. Aucune décoration qui ne porte pas d'information.

Sept principes en découlent, opposables lors d'une revue :

1. **Angles droits stricts.** Aucun rayon d'arrondi dans toute la maquette (`radius/none = 0`).
2. **La monospace porte la donnée**, pas le décor : formats, durées, cotes, références, libellés techniques. Le texte de lecture reste en Inter.
3. **La moutarde est réservée à l'action** (bouton principal) et à l'accent d'objet imprimé. Elle ne porte jamais seule une information d'état — son contraste sur fond clair est trop faible pour cela.
4. **L'aperçu d'un objet imprimé ne suit pas le thème de l'interface.** J-card, étiquettes, planche A4 et vignettes de modèle conservent leurs couleurs réelles en thème sombre : ce sont des documents, pas des surfaces applicatives.
5. **Pas d'ornement.** Ni soulignement sous un élément inactif, ni filet coloré épais, ni intitulé décoratif au-dessus d'un titre.
6. **Pas de phrase d'aide sans action.** Un texte d'interface est un libellé, une valeur ou une instruction. Les explications de confort (« un élément qui franchit un pli est signalé : il serait coupé en deux ») chargent la lecture sans rien permettre : elles sont supprimées, sur les deux formats.
7. **Un écran mobile et son écran desktop offrent les mêmes contrôles et les mêmes objets.** Seule la disposition change : panneau contre feuille, onglets contre blocs à plat. Les aperçus imprimés (J-card dépliée, étiquettes) sont le même dessin mis à l'échelle, jamais une version simplifiée.

## 2. Design tokens

Cinq collections de variables Figma, reprises telles quelles côté code.

### 2.1 Primitives

| Famille | Valeurs |
|---|---|
| `paper` | `000 #FFFFFF` · `050 #F9F9F6` · `100 #F4F4F1` · `200 #EEEEEB` · `300 #E8E8E5` · `400 #E2E3E0` · `500 #DADAD7` |
| `ink` | `050 #F1F1EE` · `300 #CCC7AA` · `400 #888571` · `500 #706C56` · `700 #4A4731` · `800 #2F312F` · `900 #1A1C1B` |
| `mustard` | `400 #FFED00` · `500 #F7E600` · `600 #D9C900` |
| `olive` | `400 #736A00` · `500 #686000` · `700 #4E4800` · `900 #1F1C00` |
| `vermilion` | `400 #DC3127` · `500 #B81211` |
| `error` | `100 #FFDAD6` · `500 #BA1A1A` · `900 #93000A` |

### 2.2 Tokens sémantiques

Aucun écran n'utilise une primitive directement : tout passe par un token sémantique, ce qui rend le thème sombre substituable sans retoucher un seul écran.

| Token | Thème clair | Thème sombre |
|---|---|---|
| `surface/background` | `#F9F9F6` | `#121311` |
| `surface/lowest` | `#FFFFFF` | `#1A1C1B` |
| `surface/low` | `#F4F4F1` | `#1F211F` |
| `surface/container` | `#EEEEEB` | `#262825` |
| `surface/high` | `#E8E8E5` | `#2F312F` |
| `surface/inverse` | `#2F312F` | `#F1F1EE` |
| `text/primary` | `#1A1C1B` | `#F1F1EE` |
| `text/variant` | `#4A4731` | `#CCC7AA` |
| `text/muted` | `#706C56` | `#9A9781` |
| `text/inverse` | `#F1F1EE` | `#1A1C1B` |
| `text/accent` | `#686000` | `#FFED00` |
| `text/on-accent` | `#1F1C00` | `#1F1C00` |
| `text/alert` | `#93000A` | `#FF8A7D` |
| `border/default` | `#706C56` | `#6B6852` |
| `border/subtle` | `#888571` | `#73715F` |
| `accent/mustard` | `#FFED00` | `#FFED00` |
| `accent/vermilion` | `#B81211` | `#FF8A7D` |
| `state/error` | `#BA1A1A` | `#FFB4AB` |

`accent/vermilion` (l'assistance IA) et `text/alert` (l'erreur) sont **délibérément distincts** : une suggestion ne doit jamais se lire comme une alerte.

### 2.3 Espacement, traits, typographie

- **Échelle d'espacement, base 4 px** : `xs 4` · `sm 8` · `md 12` · `lg 16` · `xl 24` · `2xl 32` · `3xl 48` · `4xl 64`. Aucune valeur hors échelle dans la maquette.
- **Traits** : `hairline 1` · `thick 2`. Aucune autre épaisseur.
- **Familles** : Inter (titres et texte), JetBrains Mono (données). Les styles `Display/*` utilisent Inter Extra Bold avec une approche négative : Inter Tight n'existe pas au catalogue Figma, et ce réglage produit le même dessin resserré.

### 2.4 Styles de texte

| Style | Police | Corps | Interligne | Approche |
|---|---|---|---|---|
| `Display/LG` | Inter Extra Bold | 56 | 54 | −2,2 |
| `Display/MD` | Inter Extra Bold | 40 | 40 | −1,6 |
| `Display/SM` | Inter Bold | 32 | 34 | −1,1 |
| `Headline` | Inter Bold | 24 | 28 | −0,6 |
| `Title` | Inter Bold | 20 | 24 | −0,4 |
| `Body/LG` | Inter Regular | 16 | 24 | 0 |
| `Body/MD` | Inter Regular | 14 | 20 | 0 |
| `Body/MD Medium` | Inter Medium | 14 | 20 | 0 |
| `Label/MD` | Inter Medium | 12 | 16 | +0,2 |
| `Mono/Data` | JetBrains Mono Medium | 14 | 20 | 0 |
| `Mono/Label MD` | JetBrains Mono Medium | 12 | 16 | +1,2 · capitales |
| `Mono/Label SM` | JetBrains Mono Regular | 11 | 16 | +1,1 · capitales |
| `Mono/Label XS` | JetBrains Mono Regular | 10 | 14 | +1 · capitales |

Les 13 styles sont liés aux variables `size/*`, `family/*` et `weight/*` : l'échelle typographique est opposable, une taille hors échelle est détectable.

## 3. Accessibilité

L'accessibilité est le motif premier du thème sombre, et elle est vérifiée par calcul, pas à l'œil. Toutes les valeurs ci-dessous ont été mesurées sur les 28 écrans.

Ce chapitre porte les **valeurs** ; les moyens techniques de les tenir en production (sémantique, clavier, tests automatisés) sont dans [`ARCHITECTURE.md`](./ARCHITECTURE.md) § 7. Cible commune : **WCAG 2.1 niveau AA**.

### 3.1 Contrastes (WCAG 2.1)

| Paire | Clair | Sombre | Seuil |
|---|---|---|---|
| `text/primary` sur le fond | 16,24:1 | 16,47:1 | 4,5 (AA) |
| `text/variant` sur le fond | 8,90:1 | 10,93:1 | 4,5 |
| `text/muted` sur le fond | 5,03:1 | 6,32:1 | 4,5 |
| `text/accent` sur le fond | 6,10:1 | 15,41:1 | 4,5 |
| `text/on-accent` sur la moutarde | 14,18:1 | 14,18:1 | 4,5 |
| `border/subtle` sur les surfaces | 3,04 → 3,53:1 | 3,01 → 3,77:1 | 3,0 (1.4.11) |

**État vérifié : 0 échec de contraste sur les 28 écrans**, texte et éléments non textuels compris.

Deux corrections de fond ont été nécessaires, et elles valent d'être connues :

- `ink/500` est passé de `#7C785F` à **`#706C56`**. L'ancienne valeur plafonnait à 4,23:1 sur le fond, sous le seuil AA, et elle alimente `text/muted`, `border/default` et `icon/muted` — soit les artistes, les métadonnées et tous les contours.
- `ink/400 = #888571` a été créée pour `border/subtle`, qui était à **1,62:1** : les filets structurant l'interface étaient à peine visibles alors qu'ils portent toute la hiérarchie de la direction artistique.

### 3.2 Cibles tactiles

Tout élément interactif mesure au moins 44 × 44 px sur mobile. La case à cocher fait 24 px de côté, mais sa rangée entière (`OptionRow`, 48 px) est la cible. La poignée de réordonnancement occupe 44 × 44 px pour un glyphe de 12 px : la zone est agrandie, pas le dessin.

### 3.3 L'information n'est jamais portée par la seule couleur

- L'étape active du fil d'étapes est marquée par un indicateur **présent ou absent**, pas par une nuance.
- La jauge de durée double son état d'un message écrit (« Il reste 9:16 sur cette face », « Dépassement de 2:14 »), et sa piste porte un filet pour que le remplissage moutarde ne flotte pas.
- Les cases cochées portent une coche dessinée, pas seulement un aplat.

### 3.4 Focus et clavier

`Button` possède un état `Focus` (anneau net de 3 px, lié à un token). L'ordre de tabulation et le piège de focus des superpositions relèvent de l'intégration : la maquette pose l'apparence, pas le comportement.

### 3.5 Thème

Trois valeurs : clair, sombre, ou réglage du système — cette dernière étant la valeur par défaut. La préférence est conservée sur le terminal, pas sur le compte : elle n'a pas de sens hors du poste consulté. Le thème sombre passe AA ou AAA sur toutes les paires mesurées.

Sur écran OLED, il réduit la consommation d'affichage ; ce gain étant nul sur un écran LCD, **il n'est pas revendiqué comme levier d'éco-conception** — l'argument retenu est l'accessibilité et le confort en usage prolongé.

### 3.6 Langue

L'interface existe en français et en anglais (`interface_language`, RG-01). Le contenu créé par l'utilisateur n'est jamais traduit. Mesure faite sur l'écran témoin `D09` : **l'anglais est globalement plus court que le français** — concevoir en français est donc le cas défavorable, et une maquette française qui tient garantit que l'anglais tient.

## 4. Composants

15 composants, tous branchés sur les tokens. Aucune couleur codée en dur dans la maquette.

| Composant | Variantes |
|---|---|
| `Button` | 9 — Primary / Secondary / Ghost × Default / Disabled / Focus |
| `TextField` | 4 — Default / Focus / Filled / Error |
| `StepHeader` · `StepRail` | 5 chacun — une par étape |
| `ProjectCard` | 6 — Draft / Ready × pochette Sombre / Blanc / Vermillon |
| `CapacityGauge` | 3 — Ok / Warning / Over |
| `Tab` · `SegmentedControl` · `TrackRow` · `OptionRow` · `ChoiceRow` · `Preferences` | 2 chacun |
| `StepNav` · `AISuggestion` · `PreferencesMenu` | composants simples |

## 5. Écrans

**Deux formats, le mobile en premier.** La liste des titres naît le plus souvent sur le téléphone, là où se trouve la playlist : c'est là que le projet démarre. Le compte et la sauvegarde automatique permettent de le reprendre sur un ordinateur pour la composition fine, puis de l'imprimer depuis l'un ou l'autre, une imprimante domestique se pilotant depuis le téléphone en Wi-Fi. Concevoir d'abord pour 390 px impose aussi la contrainte la plus forte à chaque écran : ce qui tient sur mobile tient sur desktop, l'inverse n'est pas vrai.

**Mobile (390 × 980)** — `M01` Accueil · `M02` Connexion · `M03` Mes projets (`M03a` vide) · `M04` Nouveau projet · `M05` à `M09` Étapes 1 à 5 (`M05a` saisie manuelle, `M05b` échec d'import Spotify, `M06a` fond et image, `M06b` suggestion IA, `M06c` élément sélectionné) · `M10` Terminé · `M11` Préférences. La maquette montre le contenu, pas le viewport : l'accueil fait 1 058 px de haut, l'étape 2 1 451 px et l'export 1 794 px, parce qu'ils portent le plus de contenu.

**Desktop (1440 × 1024)** — `D01` Accueil · `D02` Mes projets · `D03` à `D07` Étapes 1 à 5 · `D08` Terminé · `D04a` Fond et image, plus deux écrans témoins : `D04b` en thème sombre et `D04c` en anglais. Les quatre écrans de l'étape 2 font 1 320 px de haut.

Gabarit desktop : barre de 72 px (projet · fil d'étapes · préférences · action principale) puis corps à trois colonnes (contenu 300 px / objet / réglages 320 px). La colonne de gauche porte la liste des éléments et les propriétés de l'élément sélectionné ; la colonne de droite, les réglages de l'objet. Sur mobile, le parcours reste linéaire, avec une barre de projet permettant de sortir du tunnel à toute étape ; les propriétés d'un élément s'ouvrent dans une feuille basse.

**Sauvegarde automatique.** Aucun bouton « Enregistrer », sur aucun format : le projet est sauvegardé à chaque modification, et l'utilisateur le retrouve dans l'état exact où il l'a laissé.

**Ce que les deux formats partagent, écran par écran** :

- Accueil : le slogan, les deux actions, le visuel, puis « Comment ça marche » avec les cinq étapes décrites.
- Mes projets : les filtres Toutes / Brouillons / Prêtes et les cartes de projet.
- Étape 2 : la J-card dépliée en aperçu, la bascule recto / verso, les outils « + Texte » et « + Image » (mes visuels ou la bibliothèque commune de badges et motifs), les champs titre imprimé et mentions, les onglets Modèle / Fond, l'insert, le rabat, les volets, les trois modèles en vignettes (**Sombre**, **Blanc**, **Vermillon**, noms non traduits), les options de la liste (numéros, durées) et le bouton « Suggérer un titre ». La liste des éléments nomme chaque bloc lié par sa donnée (Titre, Liste des titres face A, Mentions, Durée) et chaque élément libre par sa nature (Texte, Image). La suggestion de titre propose trois titres, un champ d'affinage et les actions Ignorer / Utiliser ce titre ; elle s'affiche dans le panneau sur desktop, dans une feuille sur mobile. L'onglet Fond porte la couleur et le bouton « Suggérer une palette » ; une image de fond est un élément image posé au rang le plus bas, avec son option d'assombrissement. L'onglet Modèle porte les trois vignettes, qui servent à repartir d'un modèle après confirmation, et le choix du jeu typographique parmi les trois de Curtis ; pas d'onglet Typo séparé.
- Étapes 3 et 4 : la même étiquette en aperçu, les mêmes outils que la J-card, et les options à plat (couleur de fond avec le bouton « Reprendre la couleur de la J-card », coins arrondis, trous). Le titre de l'étiquette est un bloc lié, pas un champ.
- Étape 5 : les pièces à exporter, le support en trois choix par pièce (ordinaire, cartonné ou photo pour la J-card ; ordinaire, vinyle ou photo pour les étiquettes) et sa finition, les trois repères imprimés (découpe, pliage, contrôle 100 mm), la mise en page (serrer ou répartir), la manière d'obtenir le verso (retourner ou deux couches) et le résumé « Ce que tu vas obtenir ».
- Mes projets : cartes datées, badge Prêt / Brouillon ; une carte prête ouvre l'écran Terminé, un brouillon l'étape 1. « Voir un exemple » ouvre l'étape J-card du projet témoin.
- Terminé : les pages du PDF en aperçu (le même dessin qu'à l'étape 5), le nom du fichier avec ses caractéristiques et les trois consignes avant d'imprimer, réduites à leur intitulé.
