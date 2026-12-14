# Base de données

La base se crée par les migrations Prisma, dans [`backend/prisma/migrations/`](../backend/prisma/migrations/) : la première crée les tables, leurs contraintes, les formats de cassette, les droits et RLS. Ordre d'exécution sur une base vide :

1. [`roles.sql`](./roles.sql) — les rôles `curtis_migration` et `curtis_api`, une fois par environnement, avec le compte d'administration ; leurs mots de passe se définissent à part
2. les migrations — `npx prisma migrate deploy` depuis `backend/`, avec le rôle de migration
3. [`seed.sql`](./seed.sql) — jeu d'essai, sur la base de test uniquement
4. [`tests.sql`](./tests.sql) — tests de la base (jeu d'essai, contraintes, droits, cascades), sur la base de test uniquement. Ils se jouent dans une transaction annulée et laissent la base intacte ; la CI les rejoue à chaque pull request.

En local, `docker compose up -d` démarre les deux bases de [`compose.yaml`](../compose.yaml), celle de développement et celle de test, et y crée les rôles au premier démarrage.

Sauvegarde et restauration de la base de test :

```sh
pg_dump --format=custom --file=curtis-test.dump "$DATABASE_URL"
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" curtis-test.dump
```

`DATABASE_URL` est la chaîne de connexion de la base de test. Elle reste dans les variables d'environnement, jamais dans le dépôt.
