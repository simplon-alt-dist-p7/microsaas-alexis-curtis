import type { Palette } from './project.js';

// Les cinq palettes des couleurs de fond (SPECS § 2.2) : le fond, le texte et l'accent qui s'y
// lisent. Le front a les mêmes (frontend/…/palettes.ts), dont les tests vérifient les contrastes.
export const INK: Palette = {
  primary: '#1A1C1B',
  secondary: '#F1F1EE',
  accent: '#FFED00',
};
export const PAPER: Palette = {
  primary: '#F9F9F6',
  secondary: '#1A1C1B',
  accent: '#B81211',
};
const MUSTARD: Palette = {
  primary: '#FFED00',
  secondary: '#1A1C1B',
  accent: '#B81211',
};
export const VERMILION: Palette = {
  primary: '#B81211',
  secondary: '#F9F9F6',
  accent: '#FFED00',
};
const OLIVE: Palette = {
  primary: '#686000',
  secondary: '#F9F9F6',
  accent: '#FFED00',
};

const BACKGROUND_PALETTES = [INK, PAPER, MUSTARD, VERMILION, OLIVE];

// La palette d'une couleur de fond, parmi les cinq ; undefined pour une autre couleur.
export function paletteOfBackground(color: string): Palette | undefined {
  return BACKGROUND_PALETTES.find((palette) => palette.primary === color);
}
