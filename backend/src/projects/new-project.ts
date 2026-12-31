import type { Element } from '../elements/element.js';
import {
  placeStartingElement,
  STICKER_STARTING_ELEMENTS,
  TEMPLATES,
} from './templates.js';

// Un nouveau projet part du modèle Sombre (SPECS § 2.2) : sa palette, son jeu typographique et ses
// éléments de départ, une J-card de 3 volets à rabat standard et une liste numérotée avec les durées.
// L'étape 2 permet ensuite de repartir d'un autre modèle.
const DARK = TEMPLATES.dark;

export const NEW_PROJECT_SETTINGS = {
  primaryColor: DARK.palette.primary,
  secondaryColor: DARK.palette.secondary,
  accentColor: DARK.palette.accent,
  typeSet: DARK.typeSet,
  insertType: 'jcard',
  flapType: 'standard',
  panelCount: 3,
  numberedTracklist: true,
  showDurations: true,
};

// Ses deux étiquettes, A et B, prennent la couleur de fond de la J-card, avec la fenêtre arrondie.
export const NEW_STICKER_SETTINGS = {
  backgroundColor: DARK.palette.primary,
  windowShape: 'round',
};

// Les éléments de départ d'un nouveau projet, numérotés de 1 à 16 et empilés dans cet ordre, sans
// rotation : ceux de la J-card, l'image de couverture tout au fond, puis ceux des étiquettes.
export function newProjectElements(): Element[] {
  const startingElements = [...DARK.elements, ...STICKER_STARTING_ELEMENTS];
  return startingElements.map((element, index) =>
    placeStartingElement(element, {
      number: index + 1,
      surface: element.surface,
      posXMm: element.posXMm,
      posYMm: element.posYMm,
      widthMm: element.widthMm,
      heightMm: element.heightMm,
      rotationDegrees: 0,
      stackRank: index + 1,
    }),
  );
}
