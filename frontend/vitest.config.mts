import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Résout l'alias @/* déclaré dans tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    // jsdom simule un navigateur : les composants s'affichent comme dans une vraie page.
    environment: 'jsdom',
    // Node 26 a son propre localStorage, vide sans fichier de stockage, qui masque celui de
    // jsdom : les processus des tests s'en passent.
    execArgv: ['--no-webstorage'],
    // Testing Library s'appuie sur ces fonctions globales pour vider la page entre deux tests.
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    // next-intl importe « next/server » sans extension, ce que Node refuse dans un module ES :
    // Vite résout ces imports quand il traite lui-même le paquet (doc de next-intl, « Testing »).
    server: { deps: { inline: ['next-intl'] } },
  },
});
