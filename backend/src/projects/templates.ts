import type { DisplayedData, Surface } from '../elements/element.js';
import type { Palette } from './project.js';
import type { TypeSet } from './type-set.js';

// Les trois modèles de Curtis (SPECS § 2.2), nommés comme le jeu typographique qu'ils proposent :
// Sombre, Blanc et Vermillon.
export const TEMPLATE_NAMES = ['dark', 'white', 'vermilion'] as const;

export type TemplateName = (typeof TEMPLATE_NAMES)[number];

// Un bloc lié de départ : la donnée qu'il affiche, sa pièce et son cadre, en millimètres.
export type StartingBlock = {
  surface: Surface;
  displayedData: DisplayedData;
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
};

// Les blocs de départ, d'après la maquette D04. La J-card se lit dépliée, la façade en haut :
// 101,5 mm de large ; en hauteur, pour 3 volets, la façade (0 à 65 mm), le dos (65 à 77,5) et
// le rabat (77,5 à 104). Chaque cadre se tient à 3 mm des bords et des plis (SPECS § 2.1). La
// liste de la face B va au verso, à l'intérieur de la J-card.
export const STARTING_BLOCKS: readonly StartingBlock[] = [
  // façade : le titre, puis la durée de la face A
  {
    surface: 'jcard_front',
    displayedData: 'title',
    posXMm: 5.9,
    posYMm: 30,
    widthMm: 89.6,
    heightMm: 9,
  },
  {
    surface: 'jcard_front',
    displayedData: 'duration_a',
    posXMm: 5.9,
    posYMm: 55.3,
    widthMm: 89.6,
    heightMm: 3.5,
  },
  // dos : le titre, une seconde fois
  {
    surface: 'jcard_front',
    displayedData: 'title',
    posXMm: 5.9,
    posYMm: 68.75,
    widthMm: 89.6,
    heightMm: 5,
  },
  // rabat : la liste de la face A, et les mentions à côté
  {
    surface: 'jcard_front',
    displayedData: 'tracklist_a',
    posXMm: 5.9,
    posYMm: 80.5,
    widthMm: 55,
    heightMm: 20,
  },
  {
    surface: 'jcard_front',
    displayedData: 'notes',
    posXMm: 62.9,
    posYMm: 80.5,
    widthMm: 32.6,
    heightMm: 3.2,
  },
  {
    surface: 'jcard_back',
    displayedData: 'tracklist_b',
    posXMm: 5.9,
    posYMm: 6,
    widthMm: 89.6,
    heightMm: 30,
  },
];

// Ce qu'un modèle pose (RG-06) : une palette, un jeu typographique et des blocs de départ. Le
// modèle n'est pas conservé : rien de ce qu'il a posé n'en dépend ensuite.
export type Template = {
  palette: Palette;
  typeSet: TypeSet;
  blocks: readonly StartingBlock[];
};

// Les trois modèles posent les mêmes blocs. Chacun a le jeu typographique de son nom, et la
// palette d'une couleur de fond de l'écran : le noir, le blanc ou le vermillon.
export const TEMPLATES: Record<TemplateName, Template> = {
  dark: {
    palette: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
    typeSet: 'dark',
    blocks: STARTING_BLOCKS,
  },
  white: {
    palette: { primary: '#F9F9F6', secondary: '#1A1C1B', accent: '#B81211' },
    typeSet: 'white',
    blocks: STARTING_BLOCKS,
  },
  vermilion: {
    palette: { primary: '#B81211', secondary: '#F9F9F6', accent: '#FFED00' },
    typeSet: 'vermilion',
    blocks: STARTING_BLOCKS,
  },
};
