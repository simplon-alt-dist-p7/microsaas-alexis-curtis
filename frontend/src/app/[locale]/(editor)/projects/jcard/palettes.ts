import type { Palette } from '../../project';

// Les cinq couleurs de fond de la maquette (D04a). Chacune pose une palette entière : le texte
// et l'accent qui s'y lisent. Le texte contraste à 6,1:1 au moins avec le fond (WCAG AA : 4,5:1),
// l'accent, qui dessine le cadre de l'élément sélectionné, à 5,3:1 au moins (WCAG : 3:1).
export const BACKGROUND_PALETTES = [
  {
    name: 'ink',
    colors: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
  },
  {
    name: 'paper',
    colors: { primary: '#F9F9F6', secondary: '#1A1C1B', accent: '#B81211' },
  },
  {
    name: 'mustard',
    colors: { primary: '#FFED00', secondary: '#1A1C1B', accent: '#B81211' },
  },
  {
    name: 'vermilion',
    colors: { primary: '#B81211', secondary: '#F9F9F6', accent: '#FFED00' },
  },
  {
    name: 'olive',
    colors: { primary: '#686000', secondary: '#F9F9F6', accent: '#FFED00' },
  },
] as const satisfies readonly { name: string; colors: Palette }[];
