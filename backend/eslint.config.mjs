import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const eslintConfig = defineConfig([
  // Le client Prisma est généré : il ne se relit pas.
  globalIgnores(['src/generated/']),
  // Règles recommandées de JavaScript.
  js.configs.recommended,
  // Règles recommandées de TypeScript, y compris celles qui s'appuient sur les types
  // (par exemple : une promesse oubliée, une valeur de type « any » utilisée sans contrôle).
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        // Lit les types du projet depuis tsconfig.json.
        projectService: true,
      },
    },
  },
  // Désactive les règles de mise en forme : le formatage revient à Prettier.
  prettier,
]);

export default eslintConfig;
