import type { Palette, TemplateName } from '../../project';

// Les cinq palettes des couleurs de fond de la maquette (D04a) : le fond, le texte et l'accent
// qui s'y lisent. Le texte contraste à 6,1:1 au moins avec le fond (WCAG AA : 4,5:1), l'accent,
// qui dessine le cadre de l'élément sélectionné, à 5,3:1 au moins (WCAG : 3:1).
const INK: Palette = {
  primary: '#1A1C1B',
  secondary: '#F1F1EE',
  accent: '#FFED00',
};
const PAPER: Palette = {
  primary: '#F9F9F6',
  secondary: '#1A1C1B',
  accent: '#B81211',
};
const MUSTARD: Palette = {
  primary: '#FFED00',
  secondary: '#1A1C1B',
  accent: '#B81211',
};
const VERMILION: Palette = {
  primary: '#B81211',
  secondary: '#F9F9F6',
  accent: '#FFED00',
};
const OLIVE: Palette = {
  primary: '#686000',
  secondary: '#F9F9F6',
  accent: '#FFED00',
};

export const BACKGROUND_PALETTES = [
  { name: 'ink', colors: INK },
  { name: 'paper', colors: PAPER },
  { name: 'mustard', colors: MUSTARD },
  { name: 'vermilion', colors: VERMILION },
  { name: 'olive', colors: OLIVE },
] as const;

// La palette que pose chaque modèle, celle d'une couleur de fond ; l'API pose la même
// (backend/src/projects/templates.ts).
export const TEMPLATE_PALETTES: Record<TemplateName, Palette> = {
  dark: INK,
  white: PAPER,
  vermilion: VERMILION,
};
