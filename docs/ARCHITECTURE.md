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
| **Authentification** | Supabase Auth | Délégation de l'authentification (email/password, providers OAuth), JWT signés, gestion des sessions, MFA disponible — évite de réimplémenter un système sensible. |
| **Stockage fichiers** | Supabase Storage | Upload de cover art et d'assets utilisateur ; permissions par utilisateur via Row Level Security ; intégré au reste de Supabase. |
| **IA texte** | Gemini Flash (Google AI) | Quota free-tier généreux (1 500 req/jour), latence faible, qualité suffisante pour les suggestions de palette et de titre en V1. |
| **Hébergement front** | Vercel | Déploiement natif Next.js, edge network, ISR, free-tier suffisant. |
| **Hébergement back** | Render | Hébergement de services web avec free-tier, déploiement Git, scaling vertical à la demande. |

**Coût d'opération V1 : 0 €/mois** grâce au cumul de free-tiers (Vercel + Render + Supabase + Gemini Flash).

## 2. Découplage front / back

Le frontend (Next.js sur Vercel) et le backend (NestJS sur Render) sont **deux applications distinctes**, déployées séparément, qui communiquent par une API REST HTTPS JSON. C'est la **contrainte CDA non négociable**, et c'est aussi un choix structurant pour :

- pouvoir faire évoluer le front (notamment une application mobile native ou une PWA dans une séquence ultérieure) sans toucher au back ;
- isoler les responsabilités : le front rend l'interface et orchestre l'expérience utilisateur, le back applique les règles métier et orchestre les services tiers (IA, services musicaux) ;
- séparer les cycles de déploiement et les budgets de quota de chaque service.

Aucun appel direct du frontend vers les services tiers (IA, musique) : tout transite par le backend. Cela permet de centraliser l'authentification aux APIs externes, de contrôler les quotas, et d'éviter de fuiter les clés d'API côté client.

## 3. Patron de conception

Curtis adopte une **architecture multicouche** avec séparation forte des responsabilités, héritée du modèle natif NestJS :

- **Présentation** (controllers, DTOs, validation des entrées HTTP)
- **Métier** (services, logique applicative pure)
- **Accès données** (repositories, abstraction sur Prisma)
- **Données** (schéma Prisma, migrations, PostgreSQL)

Ce choix offre trois bénéfices concrets :
1. **Testabilité** — chaque couche se teste en isolation (mock du service depuis le controller, mock du repository depuis le service).
2. **Réutilisabilité** — la couche métier ne connaît pas HTTP et peut être appelée depuis d'autres canaux (jobs, CLI, GraphQL si besoin un jour).
3. **Lisibilité** — chaque préoccupation a un endroit unique ; un développeur·euse qui arrive sur le projet trouve la logique métier dans les services, pas éparpillée.

Une architecture hexagonale plus stricte aurait été overkill pour la V1 ; la multicouche NestJS suffit largement et reste évolutive.

## 4. Couches du back

### 4.1 Présentation

Les **controllers** exposent les routes HTTP REST (par exemple `POST /projects`, `GET /projects/:id`, `POST /projects/:id/ai/palette`). Ils valident les entrées via des **DTOs** annotés avec `class-validator` et `class-transformer`. Ils ne contiennent **aucune logique métier** : leur seul travail est d'orchestrer la couche métier et de formater la réponse.

### 4.2 Métier

Les **services** portent la logique applicative : créer un projet, répartir une tracklist sur les Faces A et B en fonction du format C46 / C60 / C90, demander une suggestion de palette à l'IA, composer le PDF d'export. Ils ne connaissent ni HTTP ni les détails du SGBD : ils manipulent des entités métier.

### 4.3 Accès données

Les **repositories** sont une fine abstraction au-dessus de Prisma, qui expose des méthodes orientées métier (`findProjectsByUser`, `saveProject`) plutôt que des requêtes brutes. Cela permet de garder les services indépendants du choix d'ORM et facilite la migration future si nécessaire.

### 4.4 Données

PostgreSQL hébergé sur Supabase. Le schéma est défini via **Prisma**, versionné dans le repo (`prisma/schema.prisma`), et les migrations sont générées et appliquées via `prisma migrate`. Les entités principales : `User`, `Project`, `Tracklist`, `JCard`, `Sticker`, `Asset`.

## 5. Choix de sécurité (application des bonnes pratiques ANSSI)

### Validation des entrées

Toutes les entrées de l'API sont validées strictement :
- **côté frontend**, via Zod sur les formulaires (feedback utilisateur immédiat) ;
- **côté backend**, via `class-validator` sur les DTOs NestJS (filet de sécurité authoritative, jamais contournable depuis le client).

Aucune donnée utilisateur ne traverse une couche sans avoir été validée et typée.

### Authentification utilisateur

Curtis délègue l'authentification à **Supabase Auth** : email + mot de passe en V1, plus la possibilité d'ajouter des providers OAuth (Google, GitHub) dans des séquences ultérieures. Les sessions sont matérialisées par des **JWT signés** vérifiés côté backend NestJS via un guard d'authentification (`@UseGuards(AuthGuard)`). Les tokens de rafraîchissement permettent une persistance de session sécurisée.

### OAuth Spotify

L'import de playlist (US-04) repose sur l'API Spotify, qui exige une autorisation utilisateur via **OAuth 2.0 Authorization Code Flow avec PKCE** :

- Scope minimum demandé : `playlist-read-private` — strictement ce dont Curtis a besoin pour lire une playlist publique ou privée appartenant à l'utilisateur. Aucun autre scope.
- L'`access_token` (durée de vie ~1h) est utilisé côté backend pour appeler l'API Spotify ; il n'est jamais exposé au frontend.
- Le `refresh_token` est stocké chiffré côté backend (colonne dédiée Postgres, chiffrement applicatif) et associé au `user_id` interne Curtis.
- L'utilisateur peut révoquer l'accès à tout moment depuis son compte Spotify ; Curtis détecte la révocation à la prochaine requête et invite à reconnecter le compte.
- Le `state` OAuth est généré côté serveur et validé au retour pour prévenir CSRF sur le callback.

### Headers HTTP de sécurité

Le backend NestJS et la couche de hosting Vercel imposent des headers stricts sur toutes les réponses :

- **Content-Security-Policy** — restreint les sources de scripts, styles, images, connexions API ; bloque les inline scripts non hashés.
- **Strict-Transport-Security** — force HTTPS sur 1 an avec `includeSubDomains` et `preload`.
- **X-Frame-Options: DENY** — empêche l'embedding de Curtis dans une iframe tierce (anti-clickjacking).
- **Referrer-Policy: strict-origin-when-cross-origin** — limite la fuite d'URL vers les sites tiers.
- **X-Content-Type-Options: nosniff** — empêche le navigateur de réinterpréter le type MIME.

Les headers sont configurés via `helmet` côté NestJS et via `next.config.js` côté frontend, avec une CSP cohérente entre les deux applications.

### Stockage des secrets

Aucun secret n'est commité dans le repo. Les variables d'environnement vivent dans :
- `.env.local` côté Vercel pour le front (jamais versionné, listé dans `.gitignore`) ;
- variables d'environnement Render pour le back ;
- `.env.example` est versionné pour documenter les clés attendues, sans jamais contenir de valeur réelle.

Les secrets critiques (clés d'API IA, JWT secrets) sont stockés côté serveur uniquement, jamais exposés au client. Aucune clé n'est compilée dans le bundle frontend.

### Permissions et cloisonnement

- Au niveau du backend, chaque route protégée vérifie l'identité de l'appelant et que la ressource demandée lui appartient (vérification `project.userId === request.userId`).
- Au niveau de la base de données, Supabase **Row Level Security (RLS)** ajoute une couche de défense en profondeur : même en cas de bug dans une requête backend, un utilisateur ne peut pas lire ou modifier les projets d'un autre.
- Les permissions sont volontairement minimales en V1 (un seul rôle utilisateur). Les rôles avancés (admin, équipe pro) viendront avec les comptes pro.

### Autres mesures

- **HTTPS** — Vercel et Render servent en HTTPS par défaut (certificats automatiques), avec enforcement côté client via HSTS (cf. Headers HTTP).
- **CORS** configuré strictement sur le backend (origines explicitement autorisées).
- **Rate limiting** sur l'API via NestJS `Throttler` pour limiter les abus et les coûts IA.
- **Logs sans données sensibles** — pas de mot de passe, pas de token, pas d'URL d'asset privé dans les logs applicatifs.

## 6. Choix de sobriété (éco-conception)

Curtis assume une démarche d'éco-conception : minimiser la consommation de ressources sans renoncer à l'expérience utilisateur.

### Sobriété des échanges API

- **Pagination par défaut** sur toute liste retournée par l'API (`limit` + cursor). Pas de liste « infinie » sans contrôle.
- **Payloads ciblés** via Prisma `select` : chaque réponse expose uniquement les champs consommés par l'écran. Pas d'over-fetching, pas d'objets imbriqués profonds par défaut.
- **Pas de polling automatique côté frontend** : les rafraîchissements sont initiés par l'utilisateur. Pour les opérations longues, une approche événementielle (SSE) est privilégiée plutôt qu'un polling périodique.

### Mise en cache

- **CDN Vercel** sur les assets statiques du front (images, fonts, bundles JS), avec invalidation versionnée.
- **Cache HTTP backend** sur les réponses API déterministes (par exemple : suggestion de palette IA pour une tracklist identique). Cache court par défaut, ajustable par endpoint.
- Pas de cache applicatif lourd (Redis) en V1 — non nécessaire au volume attendu.

### Optimisations clients

- **Code splitting Next.js** et lazy loading des composants lourds (éditeur visuel). L'utilisateur ne télécharge que ce dont il a besoin pour l'écran courant.
- **Dégradation gracieuse de l'IA** : si Gemini Flash atteint son quota free-tier, Curtis ne bloque pas le parcours, l'IA devient temporairement indisponible et l'utilisateur garde la main pour composer manuellement.

### Sobriété de l'export

Le PDF d'export est généré à la demande et place automatiquement le **maximum d'exemplaires sur une seule feuille A4** (J-card + stickers), pour économiser le papier de l'utilisateur final.

## 7. Évolutivité et migrations

Curtis aborde l'épreuve du temps sur deux faces complémentaires : la capacité à **changer** de fournisseur si on y est forcé (cas subi), et la capacité à **étendre** le périmètre à coût marginal nul dans les séquences ultérieures (cas voulu).

### 7.1 Migrations possibles (cas subi)

Chaque dépendance tierce de la V1 a un chemin de migration documenté au cas où le fournisseur changerait ses conditions ou cesserait son activité.

| Service actuel | Rôle | Alternatives migratoires |
|---|---|---|
| **Vercel** | Hébergement front | Netlify, Cloudflare Pages, AWS Amplify, auto-hébergement sur VPS |
| **Render** | Hébergement back | Fly.io, Railway, Heroku, AWS / GCP / Scaleway |
| **Supabase** | PostgreSQL + Auth + Storage | PostgreSQL self-hosted + Lucia Auth ou Auth0 + S3-compatible (MinIO, Cloudflare R2) |
| **Prisma** | ORM | TypeORM, Drizzle, Kysely (tous typés TypeScript, syntaxe différente mais le schéma de BDD reste portable) |
| **Gemini Flash** | IA texte | OpenAI, Mistral, Claude, modèles auto-hébergés (Llama, Qwen) |

L'architecture multicouche du backend (services / repositories) limite la surface d'impact d'une migration : un changement de fournisseur IA se traduit par la réécriture d'un adapter dans le service `AIService`, sans toucher au reste de l'application.

### 7.2 Anticipations d'évolution (cas voulu)

L'architecture V1 intègre quelques choix qui ne servent pas immédiatement mais préparent les séquences ultérieures, à coût marginal nul.

- **Import musical multi-fournisseurs** — la couche d'import est conçue comme un service `MusicImportService` avec un adapter par fournisseur. V1 n'expose que l'adapter Spotify ; ajouter Deezer (V1.5) ou d'autres services revient à écrire un adapter sans toucher au reste.
- **IA texte multi-fournisseurs** — même pattern d'adapter pour `AIService`. V1 utilise Gemini Flash ; basculer ou ajouter un fournisseur (OpenAI, Mistral, Claude) reste local au service.
- **IA image (V2)** — non utilisée en V1, mais le point d'extension est prêt dans `AIService`. Les fournisseurs gratuits candidats sont identifiés (Pollinations.ai, Cloudflare Workers AI) avec dégradation gracieuse entre eux.
- **Preview 3D (V3)** — le code splitting Next.js est déjà actif sur l'éditeur visuel, ce qui permettra de lazy-loader le module 3D (Three.js) sans alourdir le bundle initial de la V1.
- **PWA offline (V3)** — la séparation front/back via API REST stateless rend la PWA réalisable sans refonte architecturale, en ajoutant un service worker et la stratégie de cache associée.
- **Schéma BDD portable** — Prisma rend le schéma indépendant du SGBD. Migrer de PostgreSQL à un autre SGBD relationnel (si jamais nécessaire) reste local au schéma Prisma.

Ces choix matérialisent une « V1 ouverte » : pas de feature en avance, mais pas de plafond technique non plus.
