// Configuration de la CLI de Prisma : schéma, migrations et base visée.
// Prisma 7 ne lit plus le fichier .env de lui-même : dotenv le charge.
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // la CLI se connecte avec un rôle qui peut créer des tables ; l'application, avec curtis_api
    url: process.env['MIGRATION_DATABASE_URL'],
  },
});
