# ARCHITECTURE — Curtis

> Architecture logicielle de Curtis : stack, patron de conception, couches du back, choix de sécurité (ANSSI) et de sobriété (éco-conception). Complète le diagramme de déploiement (`diagrams/deployment.png`) avec les décisions et leurs justifications.

## 1. Stack technique

| Brique | Choix | Justification |
|---|---|---|
| **Frontend** | Next.js (TypeScript, App Router, Server Components) | Rendu hybride SSR / SSG / CSR adapté au parcours guidé ; SEO de la landing ; expérience instantanée sur l'éditeur ; écosystème React mature. |
| **Style** | SCSS modulaire | Maîtrise fine du design system éditorial (Saville / Rams) ; pas de dépendance à un framework UI lourd. |
| **Backend** | NestJS (TypeScript) | Architecture modulaire native (modules, controllers, services, providers), injection de dépendances, écosystème riche (validation, throttling, OpenAPI), lisible pour un jury CDA. |
| **ORM** | Prisma | Typage TypeScript bout-en-bout, migrations versionnées, requêtes type-safe, portabilité de la BDD (un seul changement de provider pour migrer). |
| **Base de données** | PostgreSQL (via Supabase) | SGBD relationnel mature, supporte JSONB pour les structures de projet flexibles, intégrité référentielle, free-tier 500 Mo suffisant pour la V1. |
| **Authentification** | Supabase Auth | Délégation de l'authentification (email/password, providers OAuth), JWT signés, gestion des sessions — évite de réimplémenter un système sensible. |
| **Stockage fichiers** | Supabase Storage | Upload de cover art et d'assets utilisateur ; permissions par utilisateur via Row Level Security ; intégré au reste de Supabase. |
| **IA texte** | Gemini Flash (Google AI) | Quota free-tier généreux (1 500 req/jour), latence faible, qualité suffisante pour les suggestions de palette et de titre en V1. |
| **Hébergement front** | Vercel | Déploiement natif Next.js, edge network, ISR, free-tier suffisant. |
| **Hébergement back** | Render | Hébergement de services web avec free-tier, déploiement Git, scaling vertical à la demande. |

**Coût d'opération V1 : 0 €/mois** grâce au cumul de free-tiers (Vercel + Render + Supabase + Gemini Flash).

## 2. Découplage front / back

Le frontend (Next.js sur Vercel) et le backend (NestJS sur Render) sont **deux applications distinctes**, déployées séparément, qui communiquent par une API REST HTTPS JSON. C'est la **contrainte CDA non négociable**.

Aucun appel direct du frontend vers les services tiers (IA, musique) : tout transite par le backend. Cela centralise l'authentification aux APIs externes, contrôle les quotas et évite de fuiter les clés d'API côté client.

## 3. Patron de conception

Curtis adopte une **architecture multicouche** avec séparation forte des responsabilités, héritée du modèle natif NestJS :

- **Présentation** — controllers, DTOs, validation des entrées HTTP
- **Métier** — services, logique applicative pure
- **Accès données** — repositories, abstraction sur Prisma
- **Données** — schéma Prisma, migrations, PostgreSQL

Choix justifié par la testabilité (chaque couche se mocke en isolation), la réutilisabilité (la couche métier ne dépend pas d'HTTP) et la lisibilité (une seule place pour chaque préoccupation). Une architecture hexagonale plus stricte aurait été overkill pour la V1.

## 4. Couches du back

### 4.1 Présentation

Les **controllers** exposent les routes HTTP REST (par exemple `POST /projects`, `GET /projects/:id`). Ils valident les entrées via des **DTOs** annotés avec `class-validator` et `class-transformer`. Aucune logique métier dans cette couche.

### 4.2 Métier

Les **services** portent la logique applicative : créer un projet, répartir une tracklist sur les Faces A et B selon le format (C46 / C60 / C90), demander une suggestion de palette à l'IA, composer le PDF d'export. Ils manipulent des entités métier, sans connaître HTTP ni les détails du SGBD.

### 4.3 Accès données

Les **repositories** sont une fine abstraction au-dessus de Prisma, qui expose des méthodes orientées métier (`findProjectsByUser`, `saveProject`) plutôt que des requêtes brutes. Cela garde les services indépendants du choix d'ORM.

### 4.4 Données

PostgreSQL hébergé sur Supabase. Le schéma est défini via **Prisma**, versionné dans le repo (`prisma/schema.prisma`), et les migrations sont générées et appliquées via `prisma migrate`. Les entités principales : `User`, `Project`, `Tracklist`, `JCard`, `Sticker`, `Asset`.

## 5. Choix de sécurité (application des bonnes pratiques ANSSI)

### Validation des entrées

Toutes les entrées de l'API sont validées strictement :
- côté frontend, via Zod sur les formulaires (feedback utilisateur immédiat) ;
- côté backend, via `class-validator` sur les DTOs NestJS (filet de sécurité authoritative, jamais contournable depuis le client).

Aucune donnée utilisateur ne traverse une couche sans avoir été validée et typée.

### Authentification

Curtis délègue l'authentification à **Supabase Auth** : email + mot de passe en V1. Les sessions sont matérialisées par des **JWT signés** vérifiés côté backend NestJS via un guard d'authentification (`@UseGuards(AuthGuard)`). Les tokens de rafraîchissement permettent une persistance de session sécurisée.

### Stockage des secrets

Aucun secret n'est commité dans le repo. Les variables d'environnement vivent dans :
- `.env.local` côté Vercel pour le front (jamais versionné, listé dans `.gitignore`) ;
- variables d'environnement Render pour le back ;
- `.env.example` est versionné pour documenter les clés attendues, sans valeur réelle.

Les secrets critiques (clés d'API IA, JWT secrets) sont stockés côté serveur uniquement, jamais exposés au client. Aucune clé n'est compilée dans le bundle frontend.

### Permissions et cloisonnement

- Côté backend, chaque route protégée vérifie l'identité de l'appelant et que la ressource demandée lui appartient (vérification `project.userId === request.userId`).
- Côté base de données, Supabase **Row Level Security (RLS)** ajoute une couche de défense en profondeur : même en cas de bug dans une requête backend, un utilisateur ne peut pas lire ou modifier les projets d'un autre.
- Les permissions sont volontairement minimales en V1 (un seul rôle utilisateur).

## 6. Choix de sobriété (éco-conception)

- **Pagination par défaut** sur toute liste retournée par l'API (`limit` + cursor). Pas de liste « infinie » sans contrôle.
- **Cache** — CDN Vercel sur les assets statiques du front (images, fonts, bundles JS) avec invalidation versionnée ; cache HTTP backend sur les réponses API déterministes (cache court par défaut, ajustable par endpoint).
- **Payloads limités** via Prisma `select` : chaque réponse expose uniquement les champs consommés par l'écran. Pas d'over-fetching, pas d'objets imbriqués profonds par défaut.
- **Pas de polling inutile** : les rafraîchissements sont initiés par l'utilisateur. Pour les opérations longues, une approche événementielle (SSE) est privilégiée plutôt qu'un polling périodique.
