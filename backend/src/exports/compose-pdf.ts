import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import type { LibraryItem } from '../library/library.service.js';
import type { Project } from '../projects/project.js';
import type { InterfaceLanguage } from '../users/interface-language.js';
import { drawPiece, type PieceContext } from './draw-piece.js';
import {
  imposeSheets,
  PRINTER_MARGIN_MM,
  SHEET_HEIGHT_MM,
  SHEET_WIDTH_MM,
  type LayoutOptions,
  type Placement,
} from './imposition.js';
import { BLEED_MM, MARK_LENGTH_MM } from './piece.js';
import { PRINTED_TEXTS } from './printed-texts.js';
import { TYPE_SET_STYLES, type TextStyle } from './text-styles.js';

// Un point PDF vaut 1/72 de pouce, soit 25,4/72 mm.
const POINTS_PER_MM = 72 / 25.4;

// Le repère de contrôle (SPECS § 2.3) : un trait de 100 mm, à mesurer à la règle pour vérifier que
// l'impression est à l'échelle, posé dans la place libre de la feuille. Avec sa légende, il
// demande une bande de 12 mm.
const CONTROL_MARK_MM = 100;
const CONTROL_BAND_MM = 12;
const CONTROL_TICK_MM = 2;
const CONTROL_LABEL_SIZE_MM = 2.5;

// Le dossier des polices, à côté de src et de dist : ce module est à la même profondeur dans les
// deux.
const FONTS_DIRECTORY = new URL('../../fonts/', import.meta.url);

// Ce que l'utilisateur choisit à l'étape 5 (SPECS § 2.3 et 2.4) : la mise en page, les repères à
// imprimer, et la langue des textes imprimés, celle de l'aperçu.
export type ExportOptions = LayoutOptions & {
  cutMarks: boolean;
  foldMarks: boolean;
  controlMark: boolean;
  language: InterfaceLanguage;
};

// Ce que le PDF montre en plus du projet : les dessins de la bibliothèque commune, et les
// visuels déposés, en JPEG ou en PNG, par nom de fichier.
export type PdfImages = {
  library: readonly LibraryItem[];
  visuals: ReadonlyMap<string, Buffer>;
};

function fontPath(style: TextStyle): string {
  return fileURLToPath(new URL(style.fontFile, FONTS_DIRECTORY));
}

// Le document entier, une fois écrit : PDFKit l'écrit par morceaux, comme un flux.
function pdfBuffer(document: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
  });
}

// Le repère de contrôle, le trait à l'origine du repère, sa légende dessous.
function drawControlMark(document: PDFKit.PDFDocument): void {
  document
    .moveTo(0, 0)
    .lineTo(CONTROL_MARK_MM, 0)
    .moveTo(0, -CONTROL_TICK_MM)
    .lineTo(0, CONTROL_TICK_MM)
    .moveTo(CONTROL_MARK_MM, -CONTROL_TICK_MM)
    .lineTo(CONTROL_MARK_MM, CONTROL_TICK_MM)
    .lineWidth(0.1)
    .strokeColor('#000000')
    .stroke();
  document
    .font('Helvetica')
    .fontSize(CONTROL_LABEL_SIZE_MM)
    .fillColor('#000000')
    .text(`${CONTROL_MARK_MM} mm`, 0, CONTROL_TICK_MM + 1, {
      width: CONTROL_MARK_MM,
      align: 'center',
      lineBreak: false,
    });
}

// Le repère de contrôle dans la place libre d'une face : en bas s'il y reste une bande, sinon le
// long du bord droit, couché ; une face sans place libre n'en a pas.
function placeControlMark(
  document: PDFKit.PDFDocument,
  placements: Placement[],
): void {
  let lowest = PRINTER_MARGIN_MM;
  let rightmost = PRINTER_MARGIN_MM;
  for (const placement of placements) {
    lowest = Math.max(lowest, placement.yMm + placement.heightMm);
    rightmost = Math.max(rightmost, placement.xMm + placement.widthMm);
  }
  const bottomBand = SHEET_HEIGHT_MM - PRINTER_MARGIN_MM - lowest;
  const rightBand = SHEET_WIDTH_MM - PRINTER_MARGIN_MM - rightmost;
  document.save();
  if (bottomBand >= CONTROL_BAND_MM) {
    document.translate(
      (SHEET_WIDTH_MM - CONTROL_MARK_MM) / 2,
      SHEET_HEIGHT_MM - PRINTER_MARGIN_MM - CONTROL_BAND_MM + CONTROL_TICK_MM,
    );
    drawControlMark(document);
  } else if (rightBand >= CONTROL_BAND_MM) {
    document
      .translate(
        SHEET_WIDTH_MM - PRINTER_MARGIN_MM - CONTROL_TICK_MM,
        (SHEET_HEIGHT_MM - CONTROL_MARK_MM) / 2,
      )
      .rotate(90);
    drawControlMark(document);
  }
  document.restore();
}

// Une pièce à sa place sur la feuille : son trait de coupe en retrait du fond perdu et des
// repères, et tournée si elle est couchée.
function drawPlacement(
  document: PDFKit.PDFDocument,
  project: Project,
  placement: Placement,
  context: PieceContext,
): void {
  const margin = BLEED_MM + MARK_LENGTH_MM;
  document.save();
  if (placement.rotationDegrees === 90) {
    // couchée : son coin haut gauche en haut à droite de sa place, sa largeur vers le bas
    document
      .translate(
        placement.xMm + placement.widthMm - margin,
        placement.yMm + margin,
      )
      .rotate(90);
  } else if (placement.rotationDegrees === 270) {
    // couchée dans l'autre sens : son coin haut gauche en bas à gauche, sa largeur vers le haut
    document
      .translate(
        placement.xMm + margin,
        placement.yMm + placement.heightMm - margin,
      )
      .rotate(-90);
  } else {
    document.translate(placement.xMm + margin, placement.yMm + margin);
  }
  drawPiece(document, project, placement.piece, context);
  document.restore();
}

// Une face de feuille : une page du PDF, ses pièces et le repère de contrôle.
function drawSheetSide(
  document: PDFKit.PDFDocument,
  project: Project,
  placements: Placement[],
  context: PieceContext,
  controlMark: boolean,
): void {
  document.addPage();
  // tout se dessine en millimètres, comme dans l'aperçu
  document.save().scale(POINTS_PER_MM);
  for (const placement of placements) {
    drawPlacement(document, project, placement, context);
  }
  if (controlMark) {
    placeControlMark(document, placements);
  }
  document.restore();
}

// Compose le PDF d'un projet (diagramme de séquence, composePdf) : les feuilles de sa mise en
// page, une page par face imprimée, le dos d'une feuille retournée juste après sa face ; chaque
// pièce à sa cote, dans les polices de son jeu typographique.
export function composePdf(
  project: Project,
  options: ExportOptions,
  images: PdfImages,
): Promise<Buffer> {
  const document = new PDFDocument({
    size: 'A4',
    margin: 0,
    autoFirstPage: false,
    info: { Title: project.title, Creator: 'Curtis' },
  });
  const written = pdfBuffer(document);
  const styles = TYPE_SET_STYLES[project.typeSet];
  document.registerFont(
    'title',
    fontPath(styles.title),
    styles.title.fontInstance ?? undefined,
  );
  document.registerFont(
    'text',
    fontPath(styles.text),
    styles.text.fontInstance ?? undefined,
  );
  const context: PieceContext = {
    titleFont: { name: 'title', style: styles.title },
    textFont: { name: 'text', style: styles.text },
    printedTexts: PRINTED_TEXTS[options.language],
    language: options.language,
    library: images.library,
    visuals: images.visuals,
    cutMarks: options.cutMarks,
    foldMarks: options.foldMarks,
  };
  for (const sheet of imposeSheets(project, options).sheets) {
    drawSheetSide(document, project, sheet.front, context, options.controlMark);
    if (sheet.back.length > 0) {
      drawSheetSide(
        document,
        project,
        sheet.back,
        context,
        options.controlMark,
      );
    }
  }
  document.end();
  return written;
}
