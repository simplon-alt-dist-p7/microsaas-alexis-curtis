// Les fabriques de données de test : les valeurs par défaut vivent ici, une seule fois,
// et chaque test ne change que ce qui compte pour lui.

// L'origine du front, celle de FRONTEND_URL dans vitest.config.e2e.ts. Un navigateur l'envoie
// dans l'en-tête Origin de chaque écriture, et l'API refuse les écritures qui ne la portent pas.
export const FRONTEND_ORIGIN = 'http://localhost:3000';

export type RegistrationInput = Record<string, unknown>;

// Une inscription valide, telle que le formulaire l'envoie.
export function buildRegistration(
  changes: RegistrationInput = {},
): RegistrationInput {
  return {
    name: 'Marie Dubois',
    email: 'marie.dubois@example.com',
    password: 'essai-curtis-2026',
    interfaceLanguage: 'fr',
    ...changes,
  };
}
