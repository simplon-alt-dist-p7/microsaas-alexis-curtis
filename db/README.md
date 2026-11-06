# Base de données

Ordre d'exécution sur une base vide :

1. [`schema.sql`](./schema.sql) — tables, contraintes et formats de cassette
2. [`roles.sql`](./roles.sql) — rôle du back, droits d'accès et RLS
3. [`seed.sql`](./seed.sql) — jeu d'essai, sur la base de test uniquement
4. [`tests.sql`](./tests.sql) — tests de la base (jeu d'essai, contraintes, droits, cascades), sur la base de test uniquement. Ils se jouent dans une transaction annulée et laissent la base intacte ; la CI les rejoue à chaque pull request.

Sauvegarde et restauration de la base de test :

```sh
pg_dump --format=custom --file=curtis-test.dump "$DATABASE_URL"
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" curtis-test.dump
```

`DATABASE_URL` est la chaîne de connexion de la base de test. Elle reste dans les variables d'environnement, jamais dans le dépôt.
