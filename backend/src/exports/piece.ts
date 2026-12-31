import type { Surface } from '../elements/element.js';
import { JCARD_WIDTH_MM, jcardLengthMm } from '../projects/jcard-shape.js';
import type { Project } from '../projects/project.js';

// Le fond perdu : le fond de chaque pièce déborde de 3 mm de son trait de coupe, pour qu'une
// coupe un peu à côté ne laisse pas de liseré blanc (SPECS § 2.1).
export const BLEED_MM = 3;

// Les repères de coupe et de pli, en dehors du fond perdu : 5 mm de long.
export const MARK_LENGTH_MM = 5;

// La taille d'une pièce à plat, à son trait de coupe, en millimètres : la J-card dépliée, ou une
// étiquette à la cote du gabarit de sa fenêtre.
export function pieceSizeMm(
  project: Project,
  piece: Surface,
): { widthMm: number; heightMm: number } {
  const sticker = project.stickerOf(piece);
  if (sticker === undefined) {
    return { widthMm: JCARD_WIDTH_MM, heightMm: jcardLengthMm(project) };
  }
  const outline = sticker.outline();
  return { widthMm: outline.widthMm, heightMm: outline.heightMm };
}

// La place qu'une pièce occupe sur la feuille, repères compris : sa taille, plus le fond perdu
// et la longueur des repères de chaque côté.
export function footprintMm(
  project: Project,
  piece: Surface,
): { widthMm: number; heightMm: number } {
  const size = pieceSizeMm(project, piece);
  const margin = BLEED_MM + MARK_LENGTH_MM;
  return {
    widthMm: size.widthMm + 2 * margin,
    heightMm: size.heightMm + 2 * margin,
  };
}
