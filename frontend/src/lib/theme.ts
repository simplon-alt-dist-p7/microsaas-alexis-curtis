// Le thème choisi dans les préférences reste sur l'appareil, pas sur le compte (DESIGN § 1.5) :
// le navigateur le garde dans localStorage, et l'attribut data-theme de <html> l'applique
// (src/styles/_tokens.scss). « system » suit le réglage du système : rien n'est gardé.
export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

const THEME_STORAGE_KEY = 'theme';

export function readThemePreference(): ThemePreference {
  const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }
  return 'system';
}

export function saveThemePreference(preference: ThemePreference): void {
  if (preference === 'system') {
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute('data-theme');
    return;
  }
  localStorage.setItem(THEME_STORAGE_KEY, preference);
  document.documentElement.setAttribute('data-theme', preference);
}

// Lu dans le <head>, avant le premier affichage : une page générée au build ne connaît pas
// le thème choisi, et s'afficherait d'abord dans celui du système. Si le navigateur bloque
// le stockage, la page garde le thème du système.
export const THEME_SCRIPT = `try{var theme=localStorage.getItem('${THEME_STORAGE_KEY}');if(theme==='light'||theme==='dark')document.documentElement.setAttribute('data-theme',theme)}catch(error){}`;
