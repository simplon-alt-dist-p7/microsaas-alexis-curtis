# TESTS — Curtis

> Plan de test de Curtis V1 : ce qui est testé, à quel niveau, avec quels outils, sur quels environnements et quelles données, et comment chaque campagne est jouée puis rendue.

## 1. Stratégie

Tester, c'est comparer un résultat attendu à un résultat obtenu ; un refus attendu qui se produit est un succès. Curtis teste son **comportement**, pas son implémentation : un test ne doit casser que si ce que l'utilisateur observe change.

| Niveau | Ce qui est testé | Outil | Repère |
|---|---|---|---|
| Unitaire | La logique pure : classes du domaine (`belongsTo`, `distributeTracks`, `isExpired`…), validation des entrées | Vitest | ≈ 20 % |
| Intégration | Repositories, services et routes de l'API sur une vraie base PostgreSQL ; composants de l'interface | Vitest, Testing Library | ≈ 70 % |
| Base de données | Jeu d'essai, contraintes, droits (RLS) et cascades de la base créée par les migrations | SQL ([`db/tests.sql`](../db/tests.sql)) | — |
| Acceptation | Les parcours critiques, de bout en bout, dans de vrais navigateurs | Playwright | ≈ 10 % |

Familles couvertes :

- **fonctionnelle** : à tous les niveaux ;
- **sécurité** : authentification, appartenance des ressources (403), droits en base, recherche de secrets et audit des dépendances ;
- **utilisabilité et accessibilité** : axe-core dans les tests de bout en bout, puis parcours manuel au clavier et au lecteur d'écran ([`ARCHITECTURE.md`](./ARCHITECTURE.md) § 7) ;
- **compatibilité** : Playwright sur Chromium et sur WebKit, le moteur de Safari.

Seuls les services externes sont remplacés par des doublures : envoi des e-mails, Deezer, Gemini, Supabase Storage. Le code de Curtis et sa base sont toujours testés pour de vrai.

## 2. Environnements et données

- **Poste de développement** : deux bases PostgreSQL 17 sous Docker Compose ([`compose.yaml`](../compose.yaml)), l'une pour le développement, l'autre pour les tests, en mémoire vive (`tmpfs`) et recréée à chaque démarrage. Les migrations sont appliquées à la base de test avant les tests d'intégration ; les tests se relancent à chaque sauvegarde, pour un retour en quelques secondes.
- **Intégration continue** ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) : à chaque pull request et à chaque push sur `dev`, `staging` et `main`. Une pull request ne se fusionne que si tous les jobs passent.
- **Données** : le jeu d'essai [`db/seed.sql`](../db/seed.sql) pour la base ; des fabriques dans le code de test. Chaque test crée ses propres données : l'ordre d'exécution ne compte pas.

## 3. Critères

- Un cas est réussi quand le résultat obtenu est le résultat attendu.
- Couverture visée : 70 à 85 % du code, comme repère et non comme but.
- Une campagne est close quand tous les cas passent et que chaque anomalie ouverte a son issue.

## 4. Cas de test

Chaque user story reçoit ses cas, tirés de ses critères d'acceptation : préconditions, étapes et données, résultat attendu, résultat obtenu.

| Réf. | User story | Préconditions | Étapes et données | Résultat attendu | Résultat obtenu |
|---|---|---|---|---|---|

Les 40 cas de la base sont dans [`db/tests.sql`](../db/tests.sql) : chacun nomme la règle de gestion qu'il vérifie et, pour un refus, la contrainte attendue.

## 5. Campagnes et non-régression

- **Non-régression** : la CI rejoue toute la suite à chaque pull request.
- **Campagne de fin de sprint** : la suite complète, plus les vérifications manuelles du sprint ; le bilan est consigné ici.

| Sprint | Date | Cas joués | Réussis | Anomalies | Bilan |
|---|---|---|---|---|---|
