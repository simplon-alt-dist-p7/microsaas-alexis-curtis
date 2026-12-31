# ARCHITECTURE — Curtis

> Architecture logicielle de Curtis : stack, trois couches, découpage du back, choix de sécurité et de sobriété (éco-conception). Complète le diagramme de déploiement (`diagrams/deployment.png`) avec les décisions et leurs justifications.

## 1. Stack technique

| Brique | Choix | Justification |
|---|---|---|
| **Frontend** | Next.js (TypeScript, App Router) | Rendu hybride : les pages publiques (accueil, projet exemple) sont générées au déploiement et servies par le CDN (SSG), donc rapides, sobres et bien référencées ; les écrans de l'application sont rendus dans le navigateur (CSR), qui appelle l'API. Pas de SSR : aucune page n'a besoin d'être recalculée sur le serveur à chaque visite. Composants serveur par défaut, composants client (`use client`) pour les seuls écrans interactifs (§ 6). Écosystème React mature. |
| **Style** | SCSS modulaire | Maîtrise fine du design system éditorial (Saville / Rams) ; pas de dépendance à un framework UI lourd. |
| **Backend** | NestJS (TypeScript) | Architecture modulaire native (modules, controllers, services, providers), injection de dépendances, écosystème riche (validation, throttling, OpenAPI) ; structure de projet normalisée, lisible par tout développeur qui connaît le framework. |
| **ORM** | Prisma | Typage TypeScript bout-en-bout, migrations versionnées, requêtes type-safe, portabilité de la BDD (un seul changement de provider pour migrer). |
| **Base de données** | PostgreSQL (via Supabase) | SGBD relationnel mature : intégrité référentielle, contraintes CHECK, index sur expression ; offre gratuite de 500 Mo suffisante pour la V1. |
| **Authentification** | Module `auth` du backend | Comptes gérés par l'API : adresse e-mail et mot de passe haché avec Argon2id, adresse confirmée par e-mail, session côté serveur portée par un cookie `httpOnly`. Détail au § 5. |
| **Envoi des e-mails** | Serveur SMTP | Messages du compte envoyés par le backend : confirmation de l'adresse, mot de passe oublié, changement d'adresse. Un service SMTP gratuit suffit au volume de la V1. |
| **Stockage fichiers** | Supabase Storage | Visuels personnels déposés par l'utilisateur, et PDF exportés. Les visuels sont posés en éléments image sur la J-card et les étiquettes (JPG/PNG en entrée, 5 Mo maximum, normalisés en WebP). Seul le back écrit dans le stockage : il range chaque fichier personnel sous l'identifiant de son propriétaire, dans l'un des deux buckets privés, `visuals` ou `exports` (un fichier se désigne par son bucket puis son chemin : `exports/7/….pdf`), et ne le sert au navigateur que par un lien signé, valable quelques minutes. Pour composer un PDF, il relit lui-même les visuels déposés qu'il imprime. Intégré au reste de Supabase. La bibliothèque commune n'y est pas : ses formes, ses motifs et ses badges sont des tracés vectoriels d'une seule couleur, versionnés avec le code (`backend/library`) ; l'API les sert à l'éditeur, et le PDF les lit sur place, sans dépôt à refaire dans chaque environnement. |
| **Internationalisation** | `next-intl` | Messages typés, routage localisé (`/fr`, `/en`) ; la langue retenue vient du compte utilisateur, avec repli sur l'en-tête `Accept-Language` au premier accès. |
| **Requêtes vers l'API** | TanStack Query | Les écrans rendus dans le navigateur lisent et écrivent par l'API. La bibliothèque garde les réponses en mémoire d'un écran à l'autre, suit l'état de chaque envoi (en cours, réussi, refusé) et sait enchaîner une à une les écritures d'un même projet, chacune avec la version rendue par la précédente (§ 4.3). |
| **Traitement d'image** | `sharp` (côté serveur) | Redimensionnement et conversion WebP des visuels déposés avant stockage ; contrôle de la définition réellement utile à une impression 300 dpi. |
| **Import de playlists** | API publique de Deezer | Lecture d'une playlist publique à partir de son URL : titre, artiste et durée de chaque morceau, sans clé, sans compte à relier et sans coût. |
| **IA texte** | Gemini Flash (Google AI) | Offre gratuite avec quota journalier (limites publiées dans AI Studio, variables selon le modèle), latence faible, qualité suffisante pour les suggestions de palette et de titre en V1. |
| **Hébergement front** | Vercel | Déploiement natif Next.js, réseau de périphérie (CDN et reverse-proxy inclus), offre gratuite suffisante. Relaie aussi les appels `/api/…` vers le back (§ 2). |
| **Hébergement back** | Render | Hébergement de services web avec une offre gratuite, reverse-proxy et terminaison TLS gérés, déploiement Git, montée en puissance verticale à la demande. |
| **Tests** | Vitest, Playwright et axe-core | Vitest, que génère NestJS et que documente Next.js, sert au front comme au back : tests unitaires de la logique pure, tests d'intégration sur un vrai PostgreSQL. Playwright joue les parcours critiques dans de vrais navigateurs, et axe-core y contrôle l'accessibilité (§ 7). Stratégie et plan de test : [`TESTS.md`](./TESTS.md). |

**Coût d'opération V1 : 0 €/mois** grâce au cumul des offres gratuites (Vercel + Render + Supabase + Gemini Flash + un service SMTP) et à la gratuité de l'API publique de Deezer.

**Dépendance à Supabase.** Curtis n'utilise que deux services de Supabase : la base PostgreSQL et le stockage des fichiers. La base est un PostgreSQL standard : une sauvegarde et une restauration ([`db/README.md`](../db/README.md)) suffisent pour changer d'hébergeur. Le stockage tient dans un seul service du back. Aucune règle métier ne vit chez Supabase : elles sont toutes dans le back NestJS.

## 2. Découplage front / back

Le frontend (Next.js sur Vercel, dossier `frontend/`) et le backend (NestJS sur Render, dossier `backend/`) sont **deux applications distinctes** du même dépôt, déployées séparément, qui communiquent par une API REST HTTPS JSON. Chaque partie se déploie, se teste et évolue indépendamment de l'autre ; le contrat d'API est leur seul point de couplage.

Le navigateur appelle l'API à l'adresse du front (`/api/…`) : Vercel relaie ces requêtes vers le back. Le navigateur ne voit ainsi qu'un seul site, et le cookie de session (§ 5) n'est jamais un cookie tiers, que Safari bloque par défaut. L'API applique en plus une politique CORS stricte : elle n'autorise que l'origine du front. Le navigateur ne s'adresse à Supabase que pour lire un fichier personnel (Storage), par un lien signé que le back lui a délivré ; la bibliothèque commune lui vient de l'API.

Aucun appel direct du frontend vers les services tiers (IA, musique, envoi d'e-mails) : tout transite par le backend. Cela centralise l'authentification aux APIs externes, contrôle les quotas et évite de fuiter les clés d'API côté client.

## 3. Patron de conception

Curtis adopte une **architecture en trois couches**, chacune dans son propre projet :

- **Présentation** — le front Next.js, servi par Vercel et exécuté dans le navigateur ;
- **Métier** — le back NestJS sur Render, découpé en controllers, services et repositories (§ 4) ;
- **Données** — PostgreSQL et le stockage des fichiers, sur Supabase.

La présentation n'accède jamais à la base : tout passe par le métier, et un fichier n'est lu que par le lien que le métier délivre. Choix justifié par la testabilité (chaque partie se teste isolément), la réutilisabilité (la logique métier ne dépend pas d'HTTP) et la lisibilité (une seule place pour chaque préoccupation).

## 4. Découpage du back

### 4.1 Controllers

Les **controllers** exposent les routes HTTP REST (par exemple `POST /projects`, `GET /projects/:id`). Un guard d'authentification vérifie le jeton de session avant chaque route protégée, et les entrées sont validées par des **DTOs** annotés avec `class-validator` et `class-transformer`. Aucune logique métier dans les controllers.

### 4.2 Services

Les **services** portent la logique métier : créer un projet, répartir une liste de titres sur les Faces A et B selon le format (C46 / C60 / C90), demander une suggestion de palette ou de titre à l'IA, mettre en page les pièces d'un export sur des feuilles A4 et composer son PDF. Le module `auth` suit le même découpage : son service hache et vérifie les mots de passe, ouvre et ferme les sessions, émet et consomme les jetons envoyés par e-mail. Les services manipulent des entités métier, sans connaître HTTP ni les détails du SGBD. L'appartenance est une règle métier : avant de lire ou de modifier un projet, le service vérifie qu'il appartient à l'utilisateur de la session (`project.belongsTo(userId)`) et répond 403 sinon.

Le diagramme de classes ([`diagrams/classes.png`](./diagrams/classes.png)) montre le principal du domaine : le projet, sa liste des titres et les éléments de sa J-card (US-03, US-05, US-06). Le projet connaît son format et ses parties, qui ne le connaissent pas : il garde seul les règles de sa liste. Un morceau et un élément n'existent pas sans leur projet (compositions). Un bloc lié, un texte et une image sont des éléments (héritage) : `Element` est abstraite, et chaque nature donne ses propres valeurs (`natureValues`). Trois écarts avec le MCD : un morceau a un identifiant propre, vide tant qu'il n'est pas enregistré, en plus de sa position ; chaque lien ne se parcourt que dans un sens ; la répartition des faces (RG-19) devient une opération du projet. L'utilisateur et ses sessions, les étiquettes et les exports restent hors du diagramme ; l'export du PDF, fonctionnalité principale, est détaillé par son diagramme de séquence ([`diagrams/sequence.png`](./diagrams/sequence.png)).

### 4.3 Repositories

Les **repositories** sont une fine abstraction au-dessus de Prisma, qui expose des méthodes orientées métier (`findProjectsByUser`, `saveProject`) plutôt que des requêtes brutes. Cela garde les services indépendants du choix d'ORM.

Deux appareils peuvent enregistrer le même projet. Le back donne la version du projet, l'instant de sa dernière modification, dans l'en-tête `ETag` de chaque réponse qui le renvoie ; chaque écriture la renvoie dans l'en-tête `If-Match`, comme le prévoit HTTP. Le back refuse une écriture qui part d'une version dépassée (412, *Precondition Failed*) ou qui n'en porte pas (428, *Precondition Required*) : l'éditeur recharge alors le projet. La vérification se refait dans la transaction qui enregistre : de deux enregistrements simultanés partis de la même version, un seul passe.

### 4.4 Base de données

PostgreSQL hébergé sur Supabase. La base se crée et évolue par les migrations **Prisma** ([`backend/prisma/migrations/`](../backend/prisma/migrations/)), appliquées par `prisma migrate deploy`. La première, écrite en SQL et commentée, crée toute la base, y compris ce que le schéma Prisma ne sait pas décrire : contraintes CHECK, index unique sur l'adresse en majuscules, droits et RLS. Chaque évolution passe ensuite par une nouvelle migration, comme celle qui ne vérifie l'unicité des positions d'une liste des titres qu'à la fin de la transaction : déplacer un morceau renumérote les autres ligne par ligne, et une position est un instant occupée deux fois. Le schéma Prisma ([`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma)) reprend les noms du diagramme de classes et les relie aux tables et colonnes (`jcardTitle` pour `t_projects.jcard_title`). Les entités : `User`, `Session` (une session ouverte par appareil connecté), `AccountToken` (les jetons à usage unique envoyés par e-mail), `Project` (J-card fusionnée), `Format` (référence : les trois formats et leur capacité par face), `Track`, `Sticker`, `Element` (blocs liés, textes et images posés librement, une seule table pour les trois natures), `Export` (le PDF conservé). Les visuels et les PDF sont des fichiers du Storage, la base n'en garde que le chemin. Modèles conceptuel, logique et physique dans [`diagrams/`](./diagrams/). À chaque pull request, la CI vérifie que le schéma Prisma décrit exactement la base créée par les migrations.

## 5. Choix de sécurité

### Validation des entrées

Toutes les entrées de l'API sont validées strictement :
- côté frontend, via Zod sur les formulaires (retour immédiat à l'utilisateur) ;
- côté backend, via `class-validator` sur les DTOs NestJS (filet de sécurité qui fait foi, jamais contournable depuis le client).

Aucune donnée utilisateur ne traverse une couche sans avoir été validée et typée.

### Authentification

Curtis gère ses comptes dans le module `auth` du back : adresse e-mail et mot de passe.

- **Mots de passe** : hachés avec Argon2id, la fonction que l'OWASP recommande en premier, jamais stockés ni journalisés en clair ; 12 caractères au minimum.
- **Adresse confirmée** : un compte ne permet de se connecter qu'une fois son adresse confirmée, par un lien envoyé par e-mail. Tant qu'elle ne l'est pas, une nouvelle inscription avec la même adresse remplace la précédente et reçoit son propre lien : un lien expiré ne bloque pas l'adresse. À la connexion, le mot de passe est vérifié avant la confirmation : seul qui le connaît apprend que l'adresse attend sa confirmation. Un changement d'adresse ne prend effet qu'une fois la nouvelle adresse confirmée.
- **Session côté serveur** : à la connexion, le back tire un jeton aléatoire et le pose dans un cookie `httpOnly`, `Secure` et `SameSite=Lax` ; la base n'en garde que l'empreinte (SHA-256) et la date d'expiration, 30 jours plus tard. Le guard retrouve la session à chaque requête protégée (401 sinon) ; la déconnexion la supprime. Illisible par le JavaScript de la page, le cookie échappe à une faille XSS.
- **Jetons envoyés par e-mail** (confirmation, mot de passe oublié, changement d'adresse) : aléatoires, stockés sous forme d'empreinte, supprimés dès qu'ils ont servi ; valables 24 heures, 1 heure pour une réinitialisation. Une réinitialisation ferme toutes les sessions du compte.
- **Essais répétés** : le nombre de tentatives est limité sur les routes du compte, à 5 par minute, par route et par adresse IP ; au-delà, l'API répond 429. La lecture du compte, que le front appelle à chaque page, n'est pas limitée. Aucune réponse ne révèle si une adresse est inscrite. À la connexion, une adresse inconnue coûte la même vérification de mot de passe qu'une adresse inscrite : la durée de la réponse ne la trahit pas.
- **Requêtes forgées (CSRF)** : en plus de `SameSite=Lax`, le back refuse (403) toute requête d'écriture dont l'en-tête `Origin` n'est pas celui du front, ou qui n'en porte pas ; un navigateur l'envoie sur toute écriture. `SameSite=Lax` ne suffit pas seul : pour le navigateur, un autre sous-domaine du domaine du front est du « même site », et ses requêtes emporteraient le cookie.

Pourquoi une session côté serveur plutôt qu'un JWT : Curtis n'a qu'un front et qu'une API. Une session se révoque à l'instant (déconnexion, nouveau mot de passe, suppression du compte) et ne demande aucun secret de signature, alors qu'un JWT reste valable jusqu'à son expiration, sauf à tenir une liste en base.

### Stockage des secrets

Aucun secret n'est commité dans le repo. Les variables d'environnement vivent dans :
- variables d'environnement Vercel pour le front, `.env.local` en développement (jamais versionné, listé dans `.gitignore`) ;
- variables d'environnement Render pour le back ;
- `.env.example` est versionné pour documenter les clés attendues, sans valeur réelle.

Les secrets critiques (clés d'API IA, identifiants SMTP, mot de passe de la base) sont stockés côté serveur uniquement, jamais exposés au client. Aucune clé n'est compilée dans le bundle frontend.

### Permissions et cloisonnement

- Côté back, le guard vérifie la session de l'appelant sur chaque route protégée (401 sinon), puis le service vérifie que la ressource lui appartient (`project.belongsTo(userId)`, 403 sinon).
- **CORS** : l'API n'autorise que l'origine du front (§ 2).
- Côté base de données, **Row Level Security (RLS)** est activé sur toutes les tables : l'API REST que Supabase génère automatiquement n'accède à aucune ligne. Seul le back lit et écrit les données, avec un rôle dédié (§ 8).
- Les permissions sont volontairement minimales en V1 (un seul rôle utilisateur).

## 6. Choix de sobriété (éco-conception)

- **Pagination par défaut** sur toute liste retournée par l'API, avec une taille de page bornée. Pas de liste « infinie » sans contrôle.
- **Cache** — CDN Vercel sur les assets statiques du front (images, fonts, bundles JS) avec invalidation versionnée ; cache HTTP backend sur les réponses API déterministes (cache court par défaut, ajustable par endpoint).
- **Payloads limités** via Prisma `select` : chaque réponse expose uniquement les champs consommés par l'écran. Pas d'over-fetching, pas d'objets imbriqués profonds par défaut.
- **Moins de JavaScript envoyé** : avec l'App Router, les composants sont rendus sur le serveur par défaut ; seuls les écrans interactifs (éditeur, formulaires) envoient leur code au navigateur (`use client`).
- **Pas de polling inutile** : les rafraîchissements sont initiés par l'utilisateur, aucune requête périodique en arrière-plan.
- **Sauvegarde automatique différée** — l'éditeur enregistre le projet après une courte inactivité, en regroupant les modifications : une requête par salve de changements, pas une par frappe, et aucun bouton « Enregistrer ».
- **Éditeur de composition côté client** — les éléments posés sur les pièces sont manipulés dans le navigateur et persistés en coordonnées **millimétriques**, jamais en pixels : le rendu PDF serveur reprend ces cotes telles quelles, ce qui garantit qu'un élément placé à 12,5 mm du bord y sera imprimé. La rotation est stockée en degrés. Le PDF est composé par **PDFKit** (maintenu, il incorpore les polices TrueType et en mesure le texte, et trace les dessins SVG de la bibliothèque) ; il reprend les règles de mise en page du texte de l'aperçu, écrites des deux côtés et testées des deux côtés, et les mêmes polices, versionnées avec le code (`backend/fonts`, licence OFL) comme la bibliothèque : ce qui se voit à l'écran s'imprime. Aucune image n'est rasterisée à l'édition : le visuel normalisé sert au rendu final.
- **Visuels déposés normalisés** — chaque image importée est redimensionnée et convertie en WebP côté serveur avant stockage. La définition est bornée à ce qu'exige réellement une impression à 300 dpi, fond perdu de 3 mm compris. La borne est celle de la plus grande surface imprimable, une J-card de 5 volets avec son fond perdu, 236 × 107,5 mm, soit **2 788 × 1 270 px** : un visuel déposé se réutilise ainsi d'un projet à l'autre, quel que soit le nombre de volets. L'original n'est pas conservé, ce qui limite d'autant le stockage et le volume servi. Le nom du fichier porte son propriétaire et sa définition en pixels (`visuals/7/<identifiant>-2788x1270.webp`) : la règle des 300 dpi la lit sans ouvrir le fichier, et la base ne garde pas ces caractéristiques techniques, qui appartiennent au stockage. Le dépôt n'accepte que le contenu d'un JPG ou d'un PNG, reconnu à ses premiers octets, et 5 Mo au plus.
- **PDF léger** — PDFKit ne sait pas poser une image WebP : une photo entre dans le PDF en JPEG, environ huit fois plus léger qu'un PNG, à une qualité (90) dont l'écart ne se voit pas, même agrandi à 200 %. Un visuel aux parties transparentes entre en PNG, car le JPEG perdrait sa transparence. Avec une photo sur toute la façade, l'export pèse 0,6 à 0,8 Mo, mesuré sur deux photos.
- **Thème sombre : écarté de ce chapitre.** Le gain de consommation est réel sur écran OLED, nul sur écran LCD : il n'est pas comptabilisé comme levier de sobriété. Le thème sombre relève de l'accessibilité (§ 7).

## 7. Choix d'accessibilité

Cible : **WCAG 2.1 niveau AA** (dont le RGAA est la déclinaison française). Les valeurs de contraste sont dans [`DESIGN.md`](./DESIGN.md) § 1 ; ce chapitre porte les moyens techniques de les tenir en production.

### Structure et sémantique

Balises natives d'abord (`button`, `nav`, `main`, `label`, `fieldset`), ARIA seulement en complément d'un élément natif insuffisant — jamais en remplacement. Chaque champ de formulaire porte un `label` associé, chaque image un texte alternatif, et les aperçus de J-card une description textuelle de leur contenu (titre, face, nombre de titres) : un aperçu graphique n'est pas lisible par un lecteur d'écran.

### Navigation au clavier

L'intégralité du parcours en cinq étapes est franchissable sans souris. Ordre de tabulation conforme à l'ordre de lecture, focus visible sur tout élément interactif (anneau de 3 px), piège de focus dans les superpositions (suggestion IA, préférences) avec retour au déclencheur à la fermeture, et lien d'évitement vers le contenu principal.

### Préférences du système

`prefers-color-scheme` détermine le thème par défaut ; `prefers-reduced-motion` supprime les transitions non essentielles. L'attribut `lang` du document suit la langue choisie (`fr` / `en`) : sans lui, un lecteur d'écran prononce le français avec une voix anglaise.

### Cibles et lisibilité

Zone interactive d'au moins 44 × 44 px sur mobile — au-delà des 24 × 24 px du critère 2.5.8 de WCAG 2.2, pour tenir compte de la cible 45-65 ans. Aucune information portée par la seule couleur : tout état chromatique est doublé d'un marqueur de forme, de position ou de texte. Le zoom à 200 % ne provoque ni perte de contenu ni défilement horizontal.

### Vérification

- **En intégration continue** : `axe-core` via Playwright sur les écrans clés du parcours, échec du pipeline sur toute violation de niveau A ou AA ; audit Lighthouse (volet accessibilité) sur la landing et l'éditeur.
- **Manuellement** : parcours complet au clavier seul, puis avec un lecteur d'écran (NVDA sur Windows, VoiceOver sur macOS), sur le chemin critique « liste des titres → export ».
- Les tests automatisés ne détectent qu'une partie des défauts d'accessibilité : ils évitent les régressions, ils ne remplacent pas la vérification manuelle.

## 8. Données personnelles et accès à la base

**Données personnelles traitées.** L'adresse e-mail, le nom, la langue d'interface et l'empreinte du mot de passe du compte, ses sessions ouvertes, et les contenus créés par l'utilisateur : projets, morceaux, visuels déposés, PDF exportés. Aucune donnée sensible au sens du RGPD, aucun profilage.

**Finalité et base légale.** Fournir le service demandé : composer et exporter des J-cards et des étiquettes, et retrouver ses projets. La base légale est l'exécution du service pour les données du compte et des projets.

**Durée de conservation.** Les données vivent tant que le compte est actif. Les projets inactifs depuis plus de 12 mois et leurs exports sont purgés : la base et le Storage ne gardent pas ce que personne ne consulte plus. Une session expire au bout de 30 jours, un jeton envoyé par e-mail au bout de 24 heures au plus ; les lignes expirées sont supprimées. La suppression du compte efface tout en cascade, tables et fichiers du Storage compris : c'est le droit à l'effacement, porté par la structure de la base (clefs étrangères `ON DELETE CASCADE`).

**Droits des personnes.** Accès, rectification et effacement s'exercent depuis le compte, sans intermédiaire : l'utilisateur modifie son nom, son adresse, sa langue et son mot de passe, supprime ses projets ou son compte. La politique de confidentialité et les mentions légales sont rédigées avant la mise en ligne, à partir des guides de la CNIL.

**Sous-traitants et transferts.** Supabase (base, stockage), Vercel et Render (hébergement), le service d'envoi des e-mails (messages du compte : il ne reçoit que l'adresse et le message), Google Gemini (suggestions). Seule la liste des titres est transmise au fournisseur IA, jamais les données du compte. L'import Deezer ne transmet aucune donnée personnelle : le back demande la playlist par son identifiant.

**Comptes et droits d'accès PostgreSQL.** Trois rôles, aucun partagé : un rôle de migration, `curtis_migration`, seul à exécuter le DDL (`prisma migrate deploy`), utilisé par la CI uniquement ; un rôle applicatif pour NestJS, `curtis_api`, qui lit et écrit les lignes des neuf tables (en lecture seule pour les formats) sans droit de création ni de suppression d'objets ; les rôles de l'API automatique de Supabase, à qui RLS ne laisse voir aucune ligne, puisque le front ne lit jamais la base directement. [`db/roles.sql`](../db/roles.sql) crée les deux premiers rôles, une fois par environnement, avant les migrations ; les droits sur chaque table et RLS viennent de la migration qui la crée. Les identifiants de ces rôles sont des secrets d'environnement (§ 5).

**Mots de passe.** Le back les hache avec Argon2id avant tout enregistrement et impose 12 caractères au minimum ; la base n'en garde que l'empreinte, et aucun mot de passe n'est jamais journalisé (§ 5).
