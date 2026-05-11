# Curtis

> Ton assistant mixtape — éditeur de J-cards et de stickers pour cassette audio, assisté par IA.

## Contexte

Curtis est un projet de **Micro-SaaS** développé dans le cadre du **Projet Chef-d'œuvre** de la certification **CDA — Concepteur Développeur d'Applications** (référentiel 2023).

Le dépôt est unique pour les deux phases :

- **Phase 1 — Conception** : dossier [`docs/`](./docs/) (PRD, spécifications BDD, UML, MERISE, maquettes, pitch).
- **Phase 2 — Construction** : code applicatif (`apps/`, `db/`, `tests/`, `compose.yml`…) — à venir.

Statut actuel : **Phase 1 en cours**.

## Livrables Phase 1

| Document | Étape | Description | Statut |
|---|---|---|---|
| `docs/PRD.md` | A | Product Requirements Document lean (2-5 pages) | à venir |
| `docs/recherche-jtbd.md` | A | Sources documentées du problème (Jobs To Be Done) | à venir |
| `docs/benchmark.md` | A | Analyse concurrentielle | à venir |
| `docs/SPECS.md` | B | User stories + scénarios Gherkin (≥ 5) | à venir |
| `docs/ARCHITECTURE.md` | B | Stack, patron, couches, sécurité, sobriété | à venir |
| `docs/DESIGN.md` | C | Charte, design tokens, lien Figma, RGAA 4.1 | à venir |
| `docs/moodboard.md` | C | Direction artistique et références | à venir |
| `docs/diagrams/` | B / C | UML (cas d'usage, déploiement, séquence) + MERISE (MCD/MLD/MPD) | à venir |
| `docs/PITCH.pdf` | D | Support du pitch oral (10 min) | à venir |

## Gestion de projet

Toute la gestion de projet se fait via **GitHub Projects v2** sur ce dépôt (Epics, User Stories, tâches, Milestones A/B/C/D, estimations).

- Lien GitHub Project : _à venir_
- Convention de commits : [Conventional Commits](https://www.conventionalcommits.org/)

## Stack pressentie

Front et back explicitement découplés (contrainte CDA non négociable).

- **Front** : Next.js + TypeScript + SCSS
- **Back** : NestJS + Prisma
- **BDD** : PostgreSQL (Supabase)
- **Déploiement** : Vercel (front) · Render (back) · Supabase (BDD/Auth/Storage)

Justification détaillée à venir dans `docs/ARCHITECTURE.md` (Étape B).

## Licence

Voir [`LICENSE`](./LICENSE).
