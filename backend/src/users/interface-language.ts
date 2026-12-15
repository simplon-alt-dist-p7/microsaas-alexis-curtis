// Les langues de l'interface. La base n'accepte qu'elles (contrainte t_users_interface_language_ck).
export const INTERFACE_LANGUAGES = ['fr', 'en'] as const;

export type InterfaceLanguage = (typeof INTERFACE_LANGUAGES)[number];

// Vérifie qu'un texte, lu dans la base, est bien une langue de l'interface.
export function isInterfaceLanguage(value: string): value is InterfaceLanguage {
  return INTERFACE_LANGUAGES.some((language) => language === value);
}
