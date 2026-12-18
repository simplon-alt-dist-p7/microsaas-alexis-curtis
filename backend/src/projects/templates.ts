import {
  Image,
  LinkedBlock,
  type DisplayedData,
  type Element,
  type ElementPlacement,
  type Surface,
} from '../elements/element.js';
import type { Palette } from './project.js';
import type { TypeSet } from './type-set.js';

// Les trois modèles de Curtis (SPECS § 2.2), nommés comme le jeu typographique qu'ils proposent :
// Sombre, Blanc et Vermillon.
export const TEMPLATE_NAMES = ['dark', 'white', 'vermilion'] as const;

export type TemplateName = (typeof TEMPLATE_NAMES)[number];

// Un élément de départ : un bloc lié et la donnée qu'il affiche, ou une image de la bibliothèque
// commune ; puis sa pièce et son cadre, en millimètres.
export type StartingElement = (
  | { type: 'linked_block'; displayedData: DisplayedData }
  | { type: 'image'; visualFile: string; darkened: boolean }
) & {
  surface: Surface;
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
};

// Les éléments de départ, d'après les maquettes D04 et D04a, du fond vers le dessus. La J-card se
// lit dépliée, la façade en haut : 101,5 mm de large ; en hauteur, pour 3 volets, la façade (0 à
// 65 mm), le dos (65 à 77,5) et le rabat (77,5 à 104). Une image peut aller jusqu'aux bords ; ce
// qui se lit se tient à 3 mm des bords et des plis (SPECS § 2.1). La liste de la face B va au
// verso, à l'intérieur de la J-card.
export const STARTING_ELEMENTS: readonly StartingElement[] = [
  // façade : l'image de couverture, le grain assombri, tout au fond ; la barre d'accent au-dessus
  // du titre
  {
    type: 'image',
    visualFile: 'library/grain',
    darkened: true,
    surface: 'jcard_front',
    posXMm: 0,
    posYMm: 0,
    widthMm: 101.5,
    heightMm: 65,
  },
  {
    type: 'image',
    visualFile: 'library/bar',
    darkened: false,
    surface: 'jcard_front',
    posXMm: 5.9,
    posYMm: 23,
    widthMm: 37,
    heightMm: 1.85,
  },
  // façade : le titre, puis la durée de la face A
  {
    type: 'linked_block',
    surface: 'jcard_front',
    displayedData: 'title',
    posXMm: 5.9,
    posYMm: 30,
    widthMm: 89.6,
    heightMm: 9,
  },
  {
    type: 'linked_block',
    surface: 'jcard_front',
    displayedData: 'duration_a',
    posXMm: 5.9,
    posYMm: 55.3,
    widthMm: 89.6,
    heightMm: 3.5,
  },
  // dos : le titre, une seconde fois
  {
    type: 'linked_block',
    surface: 'jcard_front',
    displayedData: 'title',
    posXMm: 5.9,
    posYMm: 68.75,
    widthMm: 89.6,
    heightMm: 5,
  },
  // rabat : la liste de la face A, et les mentions à côté
  {
    type: 'linked_block',
    surface: 'jcard_front',
    displayedData: 'tracklist_a',
    posXMm: 5.9,
    posYMm: 80.5,
    widthMm: 55,
    heightMm: 20,
  },
  {
    type: 'linked_block',
    surface: 'jcard_front',
    displayedData: 'notes',
    posXMm: 62.9,
    posYMm: 80.5,
    widthMm: 32.6,
    heightMm: 3.2,
  },
  {
    type: 'linked_block',
    surface: 'jcard_back',
    displayedData: 'tracklist_b',
    posXMm: 5.9,
    posYMm: 6,
    widthMm: 89.6,
    heightMm: 30,
  },
];

// Les éléments de départ de l'étiquette d'une face, posés pour la fenêtre arrondie, celle d'un
// nouveau projet (88,9 × 40,92 mm, fenêtre de 15,3 à 31,4 mm de haut) : le badge de la face à
// gauche de la fenêtre, le titre au-dessus, les mentions et la durée de la face en dessous. Ce qui
// se lit se tient à 3 mm des bords et de la fenêtre (SPECS § 2.1). La fenêtre occupant le centre,
// la liste des titres n'est pas posée.
function stickerStartingElements(
  surface: Surface,
  badge: string,
  duration: DisplayedData,
): StartingElement[] {
  return [
    {
      type: 'image',
      visualFile: badge,
      darkened: false,
      surface,
      posXMm: 3,
      posYMm: 19.55,
      widthMm: 7.6,
      heightMm: 7.6,
    },
    {
      type: 'linked_block',
      surface,
      displayedData: 'title',
      posXMm: 4,
      posYMm: 5,
      widthMm: 80.9,
      heightMm: 6,
    },
    {
      type: 'linked_block',
      surface,
      displayedData: 'notes',
      posXMm: 4,
      posYMm: 34.56,
      widthMm: 46,
      heightMm: 3.2,
    },
    {
      type: 'linked_block',
      surface,
      displayedData: duration,
      posXMm: 54,
      posYMm: 34.56,
      widthMm: 30.9,
      heightMm: 3.2,
    },
  ];
}

// Les éléments de départ des deux étiquettes : ceux de la face A, puis ceux de la face B.
export const STICKER_STARTING_ELEMENTS: readonly StartingElement[] = [
  ...stickerStartingElements('label_a', 'library/side-a', 'duration_a'),
  ...stickerStartingElements('label_b', 'library/side-b', 'duration_b'),
];

// Un élément de départ, posé à cette place dans la pile, dans sa classe.
export function placeStartingElement(
  element: StartingElement,
  placement: ElementPlacement,
): Element {
  if (element.type === 'image') {
    return new Image(placement, element.visualFile, element.darkened);
  }
  return new LinkedBlock(placement, element.displayedData);
}

// Ce qu'un modèle pose (RG-06) : une palette, un jeu typographique et des éléments de départ. Le
// modèle n'est pas conservé : rien de ce qu'il a posé n'en dépend ensuite.
export type Template = {
  palette: Palette;
  typeSet: TypeSet;
  elements: readonly StartingElement[];
};

// Les trois modèles posent les mêmes éléments. Chacun a le jeu typographique de son nom, et la
// palette d'une couleur de fond de l'écran : le noir, le blanc ou le vermillon.
export const TEMPLATES: Record<TemplateName, Template> = {
  dark: {
    palette: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
    typeSet: 'dark',
    elements: STARTING_ELEMENTS,
  },
  white: {
    palette: { primary: '#F9F9F6', secondary: '#1A1C1B', accent: '#B81211' },
    typeSet: 'white',
    elements: STARTING_ELEMENTS,
  },
  vermilion: {
    palette: { primary: '#B81211', secondary: '#F9F9F6', accent: '#FFED00' },
    typeSet: 'vermilion',
    elements: STARTING_ELEMENTS,
  },
};
