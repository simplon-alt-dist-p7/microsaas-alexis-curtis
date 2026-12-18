import type { Project, Surface } from '../../project';
import { STICKER_OUTLINES, stickerOn } from '../sticker/sticker-shape';
import { roundToHundredth } from './element-frame';
import { jcardPanels, JCARD_WIDTH_MM } from './jcard-shape';

// Le contenu se tient à 3 mm des bords, des plis et de la fenêtre (SPECS § 2.1).
const SAFE_MARGIN_MM = 3;

// Un nouveau texte : 60 × 10 mm sur la J-card. Sur une étiquette, 6 mm de haut, ceux de son titre
// de départ : il tient au-dessus de la fenêtre.
const NEW_TEXT_WIDTH_MM = 60;
const NEW_TEXT_HEIGHT_MM = 10;
const NEW_STICKER_TEXT_HEIGHT_MM = 6;

// Une zone de la pièce, en millimètres depuis son coin haut gauche.
type Zone = {
  leftMm: number;
  topMm: number;
  widthMm: number;
  heightMm: number;
};

// Le cadre d'un nouvel élément, sans rotation.
export type NewElementFrame = {
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
  rotationDegrees: number;
};

// La façade de la J-card dépliée : sous les volets intérieurs, s'il y en a.
function frontZone(project: Project): Zone {
  const front = jcardPanels(project).find((panel) => panel.kind === 'front');
  if (front === undefined) {
    throw new Error('Une J-card a toujours une façade');
  }
  return {
    leftMm: 0,
    topMm: front.topMm,
    widthMm: JCARD_WIDTH_MM,
    heightMm: front.lengthMm,
  };
}

// Le cadre d'un élément de cette taille, au milieu de la zone. Une cote au centième : l'API
// refuse une cote plus précise (une façade sous des volets intérieurs commence à 63,4125 mm).
function centeredIn(
  zone: Zone,
  widthMm: number,
  heightMm: number,
): NewElementFrame {
  return {
    posXMm: roundToHundredth(zone.leftMm + (zone.widthMm - widthMm) / 2),
    posYMm: roundToHundredth(zone.topMm + (zone.heightMm - heightMm) / 2),
    widthMm,
    heightMm,
    rotationDegrees: 0,
  };
}

// Le cadre d'un nouveau texte : au milieu de la façade de la J-card ; sur une étiquette, au
// milieu de la bande au-dessus de la fenêtre, pour qu'il se lise.
export function newTextFrame(
  project: Project,
  surface: Surface,
): NewElementFrame {
  const sticker = stickerOn(project, surface);
  if (sticker === undefined) {
    return centeredIn(
      frontZone(project),
      NEW_TEXT_WIDTH_MM,
      NEW_TEXT_HEIGHT_MM,
    );
  }
  const outline = STICKER_OUTLINES[sticker.windowShape];
  const bandAboveWindow = {
    leftMm: 0,
    topMm: 0,
    widthMm: outline.widthMm,
    heightMm: outline.window.topMm,
  };
  return centeredIn(
    bandAboveWindow,
    NEW_TEXT_WIDTH_MM,
    NEW_STICKER_TEXT_HEIGHT_MM,
  );
}

// Le cadre d'une nouvelle image de cette taille : au milieu de la façade de la J-card, ou de
// l'étiquette, qu'elle peut couvrir comme un fond. Elle est réduite s'il le faut pour y tenir à
// 3 mm des bords, ses proportions gardées.
export function newImageFrame(
  project: Project,
  surface: Surface,
  widthMm: number,
  heightMm: number,
): NewElementFrame {
  const sticker = stickerOn(project, surface);
  let zone = frontZone(project);
  if (sticker !== undefined) {
    const outline = STICKER_OUTLINES[sticker.windowShape];
    zone = {
      leftMm: 0,
      topMm: 0,
      widthMm: outline.widthMm,
      heightMm: outline.heightMm,
    };
  }
  const scale = Math.min(
    1,
    (zone.widthMm - 2 * SAFE_MARGIN_MM) / widthMm,
    (zone.heightMm - 2 * SAFE_MARGIN_MM) / heightMm,
  );
  return centeredIn(
    zone,
    roundToHundredth(widthMm * scale),
    roundToHundredth(heightMm * scale),
  );
}

// L'API donne au nouvel élément le numéro qui suit le plus grand : c'est le plus grand du projet.
export function newestNumber(project: Project): number {
  let newest = 0;
  for (const element of project.elements) {
    newest = Math.max(newest, element.number);
  }
  return newest;
}
