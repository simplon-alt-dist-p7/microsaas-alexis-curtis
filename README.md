# Curtis

> Tes mixtapes méritent une belle bobine.

Éditeur visuel de J-cards et de stickers pour cassette audio, assisté par IA. Curtis s'adresse aux créateurs de mixtapes — cadeaux personnels, autoproduction, petits labels indépendants — qui veulent un résultat propre sans passer trois heures sur Photoshop.

## Stack pressentie

Front et back explicitement découplés (contrainte CDA non négociable).

- **Front** : Next.js + TypeScript + SCSS
- **Back** : NestJS + Prisma
- **BDD** : PostgreSQL (Supabase)
- **Déploiement** : Vercel (front) · Render (back) · Supabase (BDD/Auth/Storage)

Justification détaillée à venir dans `docs/ARCHITECTURE.md` (Étape B).

## Licence

Voir [`LICENSE`](./LICENSE).
