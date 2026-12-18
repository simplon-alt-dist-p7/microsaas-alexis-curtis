import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // la base de test : le service db-test de compose.yaml en local, un conteneur identique en CI
    env: {
      DATABASE_URL: 'postgresql://curtis_api@localhost:5433/curtis_test',
      FRONTEND_URL: 'http://localhost:3000',
      // les tests remplacent Resend par une doublure : cette clé ne part jamais
      RESEND_API_KEY: 'cle-de-test',
      // et le stockage de Supabase aussi : cette adresse n'est jamais appelée
      SUPABASE_URL: 'https://stockage-de-test.supabase.co',
      SUPABASE_SECRET_KEY: 'cle-de-test',
    },
    // les migrations sont appliquées à la base de test avant le premier test
    globalSetup: ['./test/global-setup.ts'],
    // Les fichiers de test partagent la même base : ils passent l'un après l'autre,
    // pour qu'un test qui vide une table ne touche pas aux données d'un autre fichier.
    fileParallelism: false,
  },
});
