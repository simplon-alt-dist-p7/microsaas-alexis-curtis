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

Prérequis : Node.js dans la version du fichier [`.nvmrc`](./.nvmrc), à sélectionner avec `nvm use` depuis la racine du dépôt.

| | Front (`frontend/`) | Back (`backend/`) |
|---|---|---|
| Installer | `npm install` | `npm install` |
| Lancer | `npm run dev` → http://localhost:3000 | `npm run start:dev` → http://localhost:3001/health |
| Tester | `npm test` | `npm test` (unitaires), `npm run test:e2e` (routes) |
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
- [`db/`](./db/) — scripts PostgreSQL : création de la base, rôle du back et RLS, jeu d'essai, tests, sauvegarde et restauration

## Licence

Voir [`LICENSE`](./LICENSE).
