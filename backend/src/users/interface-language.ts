// Les langues de l'interface. La base n'accepte qu'elles (contrainte t_users_interface_language_ck).
export const INTERFACE_LANGUAGES = ['fr', 'en'] as const;

export type InterfaceLanguage = (typeof INTERFACE_LANGUAGES)[number];
