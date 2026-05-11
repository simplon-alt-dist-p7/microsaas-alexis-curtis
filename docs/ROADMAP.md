# Roadmap — Curtis

> Décompose la trajectoire produit de Curtis en séquences successives, par enrichissement progressif. La V1 (première séquence livrable de bout en bout) est détaillée dans [`PRD.md`](./PRD.md). Les versions ultérieures décrivent la progression vers le produit final, par incréments fonctionnels maîtrisés.

## V1 — MVP — « Curtis fait le job »

Première version utilisable de bout en bout. L'éditeur visuel guidé livre une J-card et des stickers de cassette prêts à imprimer.

- Parcours guidé en 5 étapes (Tracklist → J-card → Sticker Face A → Sticker Face B → Export PDF)
- Édition visuelle J-card et stickers
- Saisie manuelle de la tracklist (titre, artiste, durée)
- Export PDF imprimable (traits de coupe, lignes de pliage, **optimisation A4** — éco-conception)
- Support des formats cassette **C46 / C60 / C90**
- Compte utilisateur + sauvegarde cloud des projets (quota free-tier, à calibrer en Phase 2)
- Mobile-first responsive
- **Design system éditorial fondateur** (Peter Saville / Dieter Rams) — DA présente dès le départ
- **Assistance IA basique** :
  - Suggestion de palette de couleurs cohérente avec la tracklist
  - Proposition optionnelle de titre de mixtape
- **Recommandations d'impression** — panneau d'info à l'écran d'export : grammage suggéré (par exemple ~250 g pour la J-card, autocollant ~80 g pour les stickers), types de papier recommandés (photo brillant, mat, autocollant), références d'étiquettes du marché compatibles avec les dimensions Curtis

## V1.5 — « Curtis s'ouvre » — Imports musicaux

Élargissement des sources de tracklist pour réduire la saisie manuelle.

- Import playlist **Spotify** via URL
- Import playlist **Deezer** via URL
- Extension à d'autres services musicaux selon faisabilité d'API et conditions d'utilisation : SoundCloud, Mixcloud, Bandcamp, Apple Music, Qobuz… (sélection empirique en Phase 2)

## V2 — « Curtis devient intelligent » — IA enrichie

Montée en puissance de l'assistance créative IA.

- **Génération de cover art** à partir de la tracklist
- **Création de stickers** (« SIDE A », « SIDE B », « LIMITED EDITION »…) et tampons graphiques
- **Suggestion de typographies** cohérentes avec la palette et l'univers de la tracklist
- Principe maintenu : « l'IA accélère, l'utilisateur garde la main »

## V3 — « Curtis impressionne » — Wow & premium

Premiers différentiels visuels et premier palier commercial.

- **Preview 3D interactive** (Three.js) — visualisation de la cassette finie, J-card pliée, stickers collés, avant impression
- **Sélection interactive du papier** dans le parcours, avec prévisualisation visuelle des rendus selon le type de papier choisi (extension des recommandations d'impression V1)
- **Export HD** (premier palier freemium payant)
- **PWA installable + mode offline** — usage type application (install à l'écran d'accueil, fonctionnement hors connexion)

## V4 — « Curtis te connecte » — Social & pro

Dimension communautaire et segmentation pro.

- Dashboard avancé (gestion multi-projets, historique, recherche)
- **Partage public** de créations (galerie publique opt-in)
- **Réutilisation et duplication** des créations de la communauté (templates inspirés des créations partagées)
- **Comptes pro** : branding étendu, équipe restreinte
- **Quota de stockage étendu** pour les projets et créations sauvegardés (extension du quota free-tier V1)
- Cible naturelle d'extension : labels indés professionnels

## V5 — « Curtis archive »

Extension dédiée aux archivistes et collectionneurs.

- **Import scanné** de J-cards existantes (photo ou scan)
- **Retouche et restauration** de J-cards historiques abîmées
- **Gestion de collection** (catalogue, métadonnées, rééditions)
- Cible naturelle d'extension : archivistes, collectionneurs, médiathèques

## V6 — « Curtis te livre »

Module logistique : production professionnelle et livraison à domicile.

- **Impression chez un imprimeur partenaire** indépendant spécialisé (type StickerApp), qualité supérieure aux imprimantes domestiques
- **Choix du papier et des paramètres d'impression** dans la commande (grammage, type, finition) — extension naturelle de la sélection interactive V3
- **Découpe et pliage** prêts à coller (mutualisation industrielle)
- **Livraison à domicile** en enveloppe prête à coller
- Modèle économique : marge sur production + livraison
- Cible : ensemble des profils précédents qui veulent un rendu pro sans manipuler une imprimante

## Articulation avec le PRD

Le PRD décrit en détail la V1 (problème, cible, fonctionnalité principale, métriques, hors-périmètre, hypothèses et risques). Les renvois entre les deux documents :

- **PRD §3 (UVP — proposition de valeur unique)** présente la promesse cible de Curtis (incluant Preview 3D, IA enrichie, design system) ; les éléments hors-V1 sont précisés dans la présente roadmap.
- **PRD §4 (Fonctionnalité principale V1)** liste strictement ce que la V1 livre, et renvoie ici pour l'enrichissement.
- **PRD §6 (Hors-périmètre)** liste uniquement ce que Curtis ne fera **jamais**, dans aucune séquence (génération de musique, autres formats supports, multi-utilisateur temps réel). Tout le reste relève de cette roadmap.
