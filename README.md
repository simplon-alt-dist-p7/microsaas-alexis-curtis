# curtis.

> **Ton assistant mixtape.**
> Un éditeur de J-cards et de stickers pour cassette audio, assisté par IA.

---

## 📌 Contexte

**Curtis** est un projet de Micro-SaaS développé dans le cadre d'une étude d'avant-projet (formation CDA — Concepteur Développeur d'Applications).

L'objectif : proposer une solution **spécifique, ciblée et bien exécutée** à un problème concret vécu par une niche identifiée — les créateurs de mixtapes cassette.

---

## 🎯 Le problème

Créer une belle mixtape sur cassette, c'est toujours la galère.

Les créateurs de mixtapes (cadeaux personnels, autoprod, fanzines sonores, petits labels indépendants) n'ont **aucun outil moderne, guidé et esthétique** pour créer J-cards et étiquettes. Ils bricolent sur Word, Photoshop ou Canva avec de mauvais gabarits, perdent des heures sur la mise en page, et le résultat reste amateur.

Les rares outils existants (TaperCraft, J-Card Template) sont des **formulaires denses conçus pour des utilisateurs experts**, sans aide créative ni identité visuelle.

> *« Je voulais offrir une mixtape à ma copine. J'ai passé 3h sur Photoshop pour un résultat moche. »*

---

## 👥 Public cible

| Cible | Profil |
|---|---|
| **Cœur** | Créateurs de mixtapes personnelles, cadeaux, 20-35 ans, sensibles à l'objet et au design |
| **Secondaire** | Petits labels cassette indépendants, artistes en autoproduction |
| **Tertiaire** | Pédagogues, animateurs radio, collectifs culturels, ateliers créatifs |

---

## ✨ La solution

**Tu donnes ta tracklist. Curtis te livre une cassette prête à imprimer en 5 minutes.**

Un parcours linéaire en 5 étapes :

1. **Tracklist** — saisie manuelle ou import Spotify / Deezer
2. **J-card** — édition visuelle + assistance IA
3. **Sticker Face A**
4. **Sticker Face B**
5. **Export PDF** imprimable (traits de coupe et pliage)

### Fonctionnalité principale

> **Éditeur visuel de J-card et étiquettes cassette, assisté par IA, avec export PDF prêt à imprimer.**

### Assistance IA (Curtis t'aide)

- ✨ Génération de cover art à partir de la tracklist
- ✨ Suggestion de palette et typographie
- ✨ Création de stickers et tampons (SIDE A, Limited Edition…)
- ✨ Proposition de titre de mixtape

**Principe** : l'IA accélère, l'utilisateur garde la main.

### Bonus différenciant

**Preview 3D interactive** (Three.js) — visualiser la cassette finale avec la J-card pliée et les stickers collés avant d'imprimer. Aucun concurrent ne le propose.

---

## 🎨 Identité visuelle

Direction artistique inspirée de :

- **Peter Saville / Factory Records** — pour les templates et les outputs (photos N&B avec bandeaux colorés, typographie éditoriale forte)
- **Dieter Rams / Vitsœ** — pour l'interface (fonctionnelle, silencieuse, honnête, grille 8px)

> *« L'outil est silencieux. L'output est fort. »*

### Palette

| Couleur | Hex | Rôle |
|---|---|---|
| Blanc cassé | `#FAFAF7` | Fond |
| Noir | `#1A1A1A` | Texte principal |
| Jaune moutarde | `#FFED00` | Accent primaire (CTA) |
| Rouge vermillon | `#FF4A3C` | Accent secondaire (IA, signalétique) |

### Typographies

- **Titres** : Inter Tight (weight 700)
- **Corps** : Inter (weight 400/500)
- **Détails techniques** : JetBrains Mono (durées, codes, numéros)

---

## 🛠️ Stack technique

**100% free-tier — coût MVP : 0 €/mois**

### Frontend
- **Next.js** (React + TypeScript) — rendu hybride SSR/SSG
- **Tailwind CSS** + **shadcn/ui** (design system)
- **Fabric.js** (canvas 2D pour l'éditeur)
- **react-three-fiber** + **drei** (preview 3D)
- **Zustand** (state), **TanStack Query** (cache API)

### Backend
- **Node.js** + **NestJS** + **TypeScript** (architecture modulaire)
- **Prisma ORM** (type-safe, migrations)
- **pdf-lib** (génération PDF imprimable)

### Base de données
- **PostgreSQL** via **Supabase** (SQL relationnel, 500 MB free)

### Services externes (100% gratuit)
- **Spotify Web API** (OAuth) — import playlist
- **Deezer API** (public) — import playlist
- **Google Gemini Flash** (1500 req/jour) — IA texte : suggestions, analyse
- **Pollinations.ai** + **Cloudflare Workers AI** — IA image : cover art, stickers

### Déploiement
- **Vercel** (frontend Next.js — edge functions, CDN, ISR)
- **Render** (backend NestJS)
- **Supabase** (BDD + Auth + Storage)

### Justification des choix
- **SQL** (PostgreSQL) → données fortement relationnelles (users → projets → tracks → assets), intégrité transactionnelle requise, critère CDA respecté.
- **NestJS** → architecture structurée (modules, services, controllers), lisible et soutenable devant jury.
- **Free-tier intégral** → MVP viable à 0 €/mois, coûts IA uniquement à la conversion premium.

---

## 🗺️ Roadmap

| Version | Nom | Périmètre |
|---|---|---|
| **V1 — MVP** | Curtis fait le job | Éditeur + templates + export PDF + compte utilisateur |
| **V1.5** | Curtis devient intelligent | Assistance IA + import Spotify |
| **V2** | Curtis impressionne | Preview 3D + import Deezer + export HD |
| **V3** | Curtis te connecte | Dashboard avancé, partage, comptes pro (labels indés) |
| **V4** | Curtis te livre | Impression + livraison à domicile des J-cards et stickers (enveloppe prête à coller), via partenariat avec un imprimeur indépendant spécialisé (type StickerApp — stickers, J-cards, flyers) — mutualisation pour éviter les imprimantes domestiques peu efficaces |

> Chaque version enrichit sans diluer le périmètre — on reste **Micro-SaaS**.

---

## 📊 Analyse concurrentielle

Curtis se positionne face à 4 concurrents principaux :

- **TaperCraft** (vhs.texs.org) — le plus abouti, mais dense et daté
- **J-Card Template** (ed7n) — open source, privacy-first, mais peu créatif
- **J-Card Template** (unixispower) — minimaliste, très basique
- **JCardMaker** — design kitsch années 2000

### Différenciation

Curtis se veut **plus ciblé, mieux organisé, plus simple, plus minimaliste, plus esthétique, plus direct**. 100 % cassette audio, et uniquement cassette audio.

> *« TaperCraft est une boîte à outils. Curtis est un assistant. »*

Analyse détaillée → [`research/benchmark.md`](./research/benchmark.md)

---

## 📂 Structure du dépôt

```
/
├── README.md                  ← ce document
├── slides/                    ← présentation pitch (PDF, 10 slides)
├── wireframes/                ← wireframes desktop + mobile (12 écrans)
├── use-case-diagram/          ← diagramme UML de cas d'utilisation
└── research/
    └── benchmark.md           ← analyse concurrentielle détaillée
```

---

## 🎤 Pitch d'ouverture

> *Y'a Claude pour le code, y'a Curtis pour les cassettes.*

---

**curtis.studio** · Micro-SaaS · Étude d'avant-projet · 2026
