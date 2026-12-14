# Curtis

> Tes mixtapes méritent une belle bobine.

L'éditeur tout-en-un de J-cards et d'étiquettes pour cassette audio. Curtis s'adresse aux créateurs de mixtapes et aux artistes autoproduits qui veulent un résultat propre sans logiciel de graphisme.

## Stack

Front et back sont deux applications séparées qui communiquent par une API REST.

- **Front** : Next.js + TypeScript + SCSS
- **Back** : NestJS + Prisma
- **BDD** : PostgreSQL (Supabase)
- **Déploiement** : Vercel (front) · Render (back) · Supabase (BDD/Storage)

Justification détaillée dans [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

## Démarrer en local

Prérequis : Node.js dans la version du fichier [`.nvmrc`](./.nvmrc), à sélectionner avec `nvm use` depuis la racine du dépôt, et Docker pour les bases locales.

Bases : `docker compose up -d` depuis la racine démarre la base de développement (port 5432) et la base de test (port 5433), décrites dans [`compose.yaml`](./compose.yaml).

| | Front (`frontend/`) | Back (`backend/`) |
|---|---|---|
| Installer | `npm install` | `npm install` (génère aussi le client Prisma), puis `cp .env.example .env` |
| Créer la base | — | `npx prisma migrate deploy` |
| Lancer | `npm run dev` → http://localhost:3000 | `npm run start:dev` → http://localhost:3001/health |
| Tester | `npm test` | `npm test` (unitaires), `npm run test:e2e` (intégration, sur la base de test) |
| Vérifier | `npm run lint`, `npm run format:check` | `npm run lint`, `npm run format:check` |

Les variables d'environnement attendues par le back sont listées dans [`backend/.env.example`](./backend/.env.example).

## Documentation

- [`docs/PRD.md`](./docs/PRD.md) — problème, cible, périmètre V1, caractéristiques techniques
- [`docs/SPECS.md`](./docs/SPECS.md) — user stories, règles de composition et de mise en page
- [`docs/DESIGN.md`](./docs/DESIGN.md) — maquette Figma, écrans, accessibilité
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — stack, couches, sécurité, sobriété, accessibilité technique
- [`docs/TESTS.md`](./docs/TESTS.md) — plan de test : stratégie, environnements, cas de test, campagnes
- [`docs/diagrams/`](./docs/diagrams/) — diagrammes UML (cas d'utilisation, classes, séquence, déploiement, enchaînement des écrans) et MERISE (MCD, MLD, schéma physique)
- [`docs/benchmark.md`](./docs/benchmark.md) et [`docs/recherche-jtbd.md`](./docs/recherche-jtbd.md) — concurrence et sources du besoin
- [`db/`](./db/) — scripts PostgreSQL : rôles, jeu d'essai, tests, sauvegarde et restauration ; la création de la base est la première migration Prisma ([`backend/prisma/migrations/`](./backend/prisma/migrations/))

## Licence

Voir [`LICENSE`](./LICENSE).
