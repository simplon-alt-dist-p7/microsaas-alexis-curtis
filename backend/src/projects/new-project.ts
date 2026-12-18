import { LinkedBlock } from '../elements/element.js';
import { TEMPLATES } from './templates.js';

// Un nouveau projet part du modèle Sombre (SPECS § 2.2) : sa palette, son jeu typographique et ses
// blocs de départ, une J-card de 3 volets à rabat standard et une liste numérotée avec les durées.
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

// Les blocs liés d'un nouveau projet, numérotés de 1 à 6 et empilés dans cet ordre, sans rotation.
export function newProjectElements(): LinkedBlock[] {
  return DARK.blocks.map(
    (block, index) =>
      new LinkedBlock(
        {
          number: index + 1,
          surface: block.surface,
          posXMm: block.posXMm,
          posYMm: block.posYMm,
          widthMm: block.widthMm,
          heightMm: block.heightMm,
          rotationDegrees: 0,
          stackRank: index + 1,
        },
        block.displayedData,
      ),
  );
}
