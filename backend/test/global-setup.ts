import { execSync } from 'node:child_process';

// Avant les tests, la base de test reçoit les migrations, avec le rôle de migration,
// comme la base de production. En local, elle tourne dans Docker : docker compose up -d db-test.
export default function setup(): void {
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: {
      ...process.env,
      MIGRATION_DATABASE_URL:
        'postgresql://curtis_migration@localhost:5433/curtis_test',
    },
  });
}
