// Les fabriques de données de test : les valeurs par défaut vivent ici, une seule fois,
// et chaque test ne change que ce qui compte pour lui.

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
