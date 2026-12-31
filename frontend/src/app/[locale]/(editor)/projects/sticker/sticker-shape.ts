import type {
  ListeningSide,
  Project,
  ProjectSticker,
  Surface,
  WindowShape,
} from '../../project';

// Un rectangle aux coins arrondis, en millimètres depuis le coin haut gauche de l'étiquette.
// Chaque coin est un quart d'ellipse, de rayons radiusXMm et radiusYMm, comme les attributs rx et
// ry d'un rectangle SVG : un rayon vertical de la moitié de la hauteur arrondit tout un bout.
export type RoundedRectangle = {
  leftMm: number;
  topMm: number;
  widthMm: number;
  heightMm: number;
  radiusXMm: number;
  radiusYMm: number;
};

// Une étiquette à plat : sa taille, le rayon de ses coins, sa fenêtre.
export type StickerOutline = {
  widthMm: number;
  heightMm: number;
  cornerRadiusMm: number;
  window: RoundedRectangle;
};

// Les cotes des deux gabarits (SPECS § 2.1), en millimètres. Les coins sont toujours arrondis,
// et la fenêtre centrée sur la largeur. L'API a les mêmes (backend/src/stickers/sticker-shape.ts).
export const STICKER_OUTLINES: Record<WindowShape, StickerOutline> = {
  // gabarit CL4RC : une fenêtre ovale, dont les bouts sont des demi-ellipses
  round: {
    widthMm: 88.9,
    heightMm: 40.92,
    cornerRadiusMm: 1.59,
    window: {
      leftMm: 15.4,
      topMm: 15.3,
      widthMm: 58.1,
      heightMm: 16.1,
      radiusXMm: 8.9,
      radiusYMm: 8.05,
    },
  },
  // gabarit CL-SQ : une fenêtre rectangulaire, aux coins arrondis comme l'étiquette
  square: {
    widthMm: 88.56,
    heightMm: 40.25,
    cornerRadiusMm: 1.03,
    window: {
      leftMm: 13.605,
      topMm: 15.21,
      widthMm: 61.35,
      heightMm: 15.67,
      radiusXMm: 1.03,
      radiusYMm: 1.03,
    },
  },
};

// L'emplacement des éléments de l'étiquette de chaque face.
export const STICKER_SURFACES: Record<ListeningSide, Surface> = {
  A: 'label_a',
  B: 'label_b',
};

// L'étiquette qui porte un emplacement ; aucune pour le recto et le verso de la J-card.
export function stickerOn(
  project: Project,
  surface: Surface,
): ProjectSticker | undefined {
  return project.stickers.find(
    (sticker) => STICKER_SURFACES[sticker.side] === surface,
  );
}

// L'étiquette d'une face : un projet a toujours les deux (RG-12).
export function stickerOfSide(
  project: Project,
  side: ListeningSide,
): ProjectSticker {
  const sticker = project.stickers.find((each) => each.side === side);
  if (sticker === undefined) {
    throw new Error(`Un projet a toujours l'étiquette de la face ${side}`);
  }
  return sticker;
}
