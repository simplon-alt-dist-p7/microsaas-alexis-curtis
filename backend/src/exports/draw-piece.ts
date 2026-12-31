import { Image, type Element, type Surface } from '../elements/element.js';
import type { PrintedTexts } from '../elements/printed-lines.js';
import type { LibraryItem } from '../library/library.service.js';
import {
  foldsMm,
  HUB_HOLE_RADIUS_MM,
  hubHoles,
} from '../projects/jcard-shape.js';
import type { Palette, Project } from '../projects/project.js';
import type { RoundedRectangle } from '../stickers/sticker-shape.js';
import type { InterfaceLanguage } from '../users/interface-language.js';
import { BLEED_MM, MARK_LENGTH_MM, pieceSizeMm } from './piece.js';
import { inStyleCase, layoutLines } from './text-layout.js';
import type { TextStyle } from './text-styles.js';

// Une image assombrie garde 60 % de sa luminosité, comme dans l'aperçu : ce qui est posé dessus
// reste lisible.
const DARKENED_BRIGHTNESS = 0.6;

// Les traits de coupe et de pli, et le contour d'une étiquette : un filet de 0,1 mm.
const MARK_STROKE_MM = 0.1;
const MARK_COLOR = '#000000';
const FOLD_DASHES_MM = 1;

// Une police enregistrée dans le document, et le style qui la mesure.
export type PrintedFont = { name: string; style: TextStyle };

// Ce qu'il faut pour dessiner une pièce, en plus du projet.
export type PieceContext = {
  // les polices du jeu typographique du projet : celle du titre, celle du reste
  titleFont: PrintedFont;
  textFont: PrintedFont;
  printedTexts: PrintedTexts;
  language: InterfaceLanguage;
  // les dessins de la bibliothèque commune, et les visuels déposés, en JPEG ou en PNG, par nom de
  // fichier
  library: readonly LibraryItem[];
  visuals: ReadonlyMap<string, Buffer>;
  // les repères à imprimer
  cutMarks: boolean;
  foldMarks: boolean;
};

// Une couleur #RRGGBB assombrie : chaque composante à 60 %.
export function darkenedColor(color: string): string {
  let darkened = '#';
  for (const start of [1, 3, 5]) {
    const channel = Number.parseInt(color.slice(start, start + 2), 16);
    darkened += Math.round(channel * DARKENED_BRIGHTNESS)
      .toString(16)
      .padStart(2, '0');
  }
  return darkened.toUpperCase();
}

// Le tracé d'un rectangle aux coins arrondis, en SVG : un quart d'ellipse à chaque coin, de
// rayons radiusXMm et radiusYMm, comme un <rect rx ry> de l'aperçu.
export function roundedRectanglePath(rectangle: RoundedRectangle): string {
  const { leftMm, topMm, widthMm, heightMm, radiusXMm, radiusYMm } = rectangle;
  const right = leftMm + widthMm;
  const bottom = topMm + heightMm;
  const arc = `A ${radiusXMm} ${radiusYMm} 0 0 1`;
  return [
    `M ${leftMm + radiusXMm} ${topMm}`,
    `L ${right - radiusXMm} ${topMm}`,
    `${arc} ${right} ${topMm + radiusYMm}`,
    `L ${right} ${bottom - radiusYMm}`,
    `${arc} ${right - radiusXMm} ${bottom}`,
    `L ${leftMm + radiusXMm} ${bottom}`,
    `${arc} ${leftMm} ${bottom - radiusYMm}`,
    `L ${leftMm} ${topMm + radiusYMm}`,
    `${arc} ${leftMm + radiusXMm} ${topMm}`,
    'Z',
  ].join(' ');
}

// Fait tourner le dessin qui suit autour du centre d'un élément, comme dans l'aperçu.
function rotateAroundCenter(
  document: PDFKit.PDFDocument,
  element: Element,
): void {
  const centerX = element.posXMm + element.widthMm / 2;
  const centerY = element.posYMm + element.heightMm / 2;
  document.rotate(element.rotationDegrees, { origin: [centerX, centerY] });
}

// Les lignes d'un texte ou d'un bloc lié, placées comme l'aperçu les place, dans la police du
// titre pour un bloc titre et dans celle du texte pour le reste.
function drawText(
  document: PDFKit.PDFDocument,
  project: Project,
  element: Element,
  color: string,
  context: PieceContext,
): void {
  const values = element.values();
  const isTitle =
    values.type === 'linked_block' && values.displayedData === 'title';
  const font = isTitle ? context.titleFont : context.textFont;
  const lines = inStyleCase(
    element.printedLines(project, context.printedTexts),
    font.style,
    context.language,
  );
  // la largeur d'un texte pour une taille de 1, lue dans la police
  const measure = (text: string): number =>
    document.font(font.name).fontSize(1).widthOfString(text);
  const placedLines = layoutLines(element, lines, font.style, measure);
  document.save();
  rotateAroundCenter(document, element);
  document.font(font.name).fillColor(color);
  for (const line of placedLines) {
    const options = {
      lineBreak: false,
      baseline: 'alphabetic' as const,
      characterSpacing: line.letterSpacing,
    };
    document.fontSize(line.size);
    document.text(line.start.text, line.start.x, line.baseline, options);
    if (line.end !== null) {
      document.text(line.end.text, line.end.x, line.baseline, options);
    }
  }
  document.restore();
}

// Une image : un dessin de la bibliothèque, peint dans la couleur de la palette qu'il demande, ou
// un visuel déposé ; l'un et l'autre étirés à la taille du cadre, comme dans l'aperçu.
function drawImage(
  document: PDFKit.PDFDocument,
  image: Image,
  palette: Readonly<Palette>,
  context: PieceContext,
): void {
  document.save();
  rotateAroundCenter(document, image);
  const name = image.visualFile.replace(/^library\//, '');
  const item = context.library.find((each) => each.name === name);
  const visual = context.visuals.get(image.visualFile);
  if (item !== undefined) {
    const color = palette[item.color];
    document
      .translate(image.posXMm, image.posYMm)
      .scale(image.widthMm / item.widthMm, image.heightMm / item.heightMm)
      .path(item.path)
      .fill(image.darkened ? darkenedColor(color) : color, 'even-odd');
  } else if (visual !== undefined) {
    document.image(visual, image.posXMm, image.posYMm, {
      width: image.widthMm,
      height: image.heightMm,
    });
    // un voile noir à 40 % garde 60 % de la luminosité de chaque point
    if (image.darkened) {
      document
        .rect(image.posXMm, image.posYMm, image.widthMm, image.heightMm)
        .fillOpacity(1 - DARKENED_BRIGHTNESS)
        .fill('#000000');
    }
  }
  document.restore();
}

// Les traits de coupe : aux quatre coins, en dehors du fond perdu, dans le prolongement des bords.
function drawCutMarks(
  document: PDFKit.PDFDocument,
  widthMm: number,
  heightMm: number,
): void {
  const near = BLEED_MM;
  const far = BLEED_MM + MARK_LENGTH_MM;
  for (const y of [0, heightMm]) {
    document.moveTo(-far, y).lineTo(-near, y);
    document.moveTo(widthMm + near, y).lineTo(widthMm + far, y);
  }
  for (const x of [0, widthMm]) {
    document.moveTo(x, -far).lineTo(x, -near);
    document.moveTo(x, heightMm + near).lineTo(x, heightMm + far);
  }
  document.lineWidth(MARK_STROKE_MM).strokeColor(MARK_COLOR).stroke();
}

// Les lignes de pliage de la J-card : en tirets, de part et d'autre, en dehors du fond perdu.
function drawFoldMarks(
  document: PDFKit.PDFDocument,
  project: Project,
  widthMm: number,
): void {
  const near = BLEED_MM;
  const far = BLEED_MM + MARK_LENGTH_MM;
  for (const foldMm of foldsMm(project.panels())) {
    document.moveTo(-far, foldMm).lineTo(-near, foldMm);
    document.moveTo(widthMm + near, foldMm).lineTo(widthMm + far, foldMm);
  }
  document
    .lineWidth(MARK_STROKE_MM)
    .strokeColor(MARK_COLOR)
    .dash(FOLD_DASHES_MM, { space: FOLD_DASHES_MM })
    .stroke()
    .undash();
}

// Les découpes que la forme prévoit, toujours tracées, dans la couleur du texte de la pièce, qui
// se lit sur son fond (SPECS § 2.3) : le contour d'une étiquette, ses coins et sa fenêtre ; les
// deux trous d'une U-card, au recto comme au verso.
function drawCutContours(
  document: PDFKit.PDFDocument,
  project: Project,
  piece: Surface,
  color: string,
): void {
  const sticker = project.stickerOf(piece);
  if (sticker !== undefined) {
    const outline = sticker.outline();
    const contour = {
      leftMm: 0,
      topMm: 0,
      widthMm: outline.widthMm,
      heightMm: outline.heightMm,
      radiusXMm: outline.cornerRadiusMm,
      radiusYMm: outline.cornerRadiusMm,
    };
    document
      .path(roundedRectanglePath(contour))
      .path(roundedRectanglePath(outline.window));
  } else {
    for (const hole of hubHoles(project.panels())) {
      document.circle(hole.centerXMm, hole.centerYMm, HUB_HOLE_RADIUS_MM);
    }
  }
  document.lineWidth(MARK_STROKE_MM).strokeColor(color).stroke();
}

// Dessine une pièce, son coin haut gauche à l'origine du repère, en millimètres : son fond avec
// le fond perdu, ses éléments du fond vers le dessus, ses découpes, puis ses repères.
export function drawPiece(
  document: PDFKit.PDFDocument,
  project: Project,
  piece: Surface,
  context: PieceContext,
): void {
  const { widthMm, heightMm } = pieceSizeMm(project, piece);
  const palette = project.paletteOf(piece);
  document.save();
  // rien ne déborde du fond perdu
  document
    .rect(-BLEED_MM, -BLEED_MM, widthMm + 2 * BLEED_MM, heightMm + 2 * BLEED_MM)
    .clip();
  document
    .rect(-BLEED_MM, -BLEED_MM, widthMm + 2 * BLEED_MM, heightMm + 2 * BLEED_MM)
    .fill(palette.primary);
  for (const element of project.elements) {
    if (element.surface !== piece) {
      continue;
    }
    if (element instanceof Image) {
      drawImage(document, element, palette, context);
    } else {
      drawText(document, project, element, palette.secondary, context);
    }
  }
  document.restore();
  drawCutContours(document, project, piece, palette.secondary);
  if (context.cutMarks) {
    drawCutMarks(document, widthMm, heightMm);
  }
  // une étiquette n'a pas de pli
  if (context.foldMarks && project.stickerOf(piece) === undefined) {
    drawFoldMarks(document, project, widthMm);
  }
}
