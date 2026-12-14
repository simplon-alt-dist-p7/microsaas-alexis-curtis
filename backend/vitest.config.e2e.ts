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
    },
    // les migrations sont appliquées à la base de test avant le premier test
    globalSetup: ['./test/global-setup.ts'],
  },
});
