import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Résout les alias de chemins déclarés dans tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
  },
});
