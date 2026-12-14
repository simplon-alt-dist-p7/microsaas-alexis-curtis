-- Curtis V1 : les rôles de la base, à créer une fois par environnement, avant les migrations,
-- avec le compte d'administration. Leurs mots de passe se définissent à part, jamais dans le dépôt.
-- Les droits sur chaque table viennent de la migration qui la crée.

-- curtis_migration crée et modifie les tables, par les migrations Prisma
CREATE ROLE curtis_migration LOGIN;
GRANT USAGE, CREATE ON SCHEMA public TO curtis_migration;

-- curtis_api, le rôle du back : il lit et écrit les lignes, sans toucher à la structure
CREATE ROLE curtis_api LOGIN;
GRANT USAGE ON SCHEMA public TO curtis_api;
