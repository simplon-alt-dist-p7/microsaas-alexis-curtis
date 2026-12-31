import type { Element } from '../elements/element.js';
import { placeStartingElement, TEMPLATES } from './templates.js';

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

// Ses deux étiquettes, A et B, prennent la couleur de fond de la J-card,
// avec les coins arrondis et les trous des moyeux.
export const NEW_STICKER_SETTINGS = {
  backgroundColor: DARK.palette.primary,
  roundedCorners: true,
  hubHoles: true,
};

// Les éléments de départ d'un nouveau projet, numérotés de 1 à 8 et empilés dans cet ordre, sans
// rotation : l'image de couverture tout au fond.
export function newProjectElements(): Element[] {
  return DARK.elements.map((element, index) =>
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
