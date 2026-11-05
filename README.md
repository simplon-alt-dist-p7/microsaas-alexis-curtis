# Curtis

> Tes mixtapes méritent une belle bobine.

L'éditeur tout-en-un de J-cards et d'étiquettes pour cassette audio. Curtis s'adresse aux créateurs de mixtapes et aux artistes autoproduits qui veulent un résultat propre sans passer trois heures sur Photoshop.

## Stack

Front et back sont deux applications séparées qui communiquent par une API REST.

- **Front** : Next.js + TypeScript + SCSS
- **Back** : NestJS + Prisma
- **BDD** : PostgreSQL (Supabase)
- **Déploiement** : Vercel (front) · Render (back) · Supabase (BDD/Auth/Storage)

Justification détaillée dans [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

## Documentation

- [`docs/PRD.md`](./docs/PRD.md) — problème, cible, périmètre V1, caractéristiques techniques
- [`docs/SPECS.md`](./docs/SPECS.md) — user stories, règles de mise en page, scénarios Gherkin
- [`docs/DESIGN.md`](./docs/DESIGN.md) — direction artistique, design tokens, accessibilité, écrans
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — stack, couches, sécurité, sobriété, accessibilité technique
- [`docs/diagrams/`](./docs/diagrams/) — diagrammes UML (cas d'utilisation, classes, séquence, déploiement), enchaînement des écrans et MERISE (MCD, MLD, schéma physique)
- [`db/mpd.sql`](./db/mpd.sql) — script de création de la base PostgreSQL
- [`db/roles.sql`](./db/roles.sql) — rôle du back, droits d'accès et RLS
- [`docs/benchmark.md`](./docs/benchmark.md) et [`docs/recherche-jtbd.md`](./docs/recherche-jtbd.md) — concurrence et sources du besoin

## Licence

Voir [`LICENSE`](./LICENSE).
