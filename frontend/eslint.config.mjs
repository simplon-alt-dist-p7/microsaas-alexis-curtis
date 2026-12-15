import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Règles recommandées de TypeScript qui s'appuient sur les types, comme dans le back
  // (par exemple : une promesse oubliée, une valeur de type « any » utilisée sans contrôle).
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        // Lit les types du projet depuis tsconfig.json. Ce fichier-ci, en JavaScript, n'y figure
        // pas : il est lu avec les réglages par défaut de TypeScript.
        projectService: {
          allowDefaultProject: ['eslint.config.mjs'],
        },
      },
    },
  },
  // Désactive les règles de mise en forme : le formatage revient à Prettier.
  prettier,
  // Fichiers que ESLint ne vérifie pas (ceux que Next.js génère).
  globalIgnores([
    // exclusions par défaut d’eslint-config-next
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
  ]),
]);

export default eslintConfig;
