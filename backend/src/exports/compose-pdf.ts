import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import type { Surface } from '../elements/element.js';
import type { LibraryItem } from '../library/library.service.js';
import type { Project } from '../projects/project.js';
import type { InterfaceLanguage } from '../users/interface-language.js';
import { drawPiece, type PieceContext } from './draw-piece.js';
import { pieceSizeMm } from './piece.js';
import { PRINTED_TEXTS } from './printed-texts.js';
import { TYPE_SET_STYLES, type TextStyle } from './text-styles.js';

// Une feuille A4 debout, en millimètres ; un point PDF vaut 1/72 de pouce, soit 25,4/72 mm.
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const POINTS_PER_MM = 72 / 25.4;

// Le repère de contrôle (SPECS § 2.3) : un trait de 100 mm, à mesurer à la règle pour vérifier que
// l'impression est à l'échelle, posé en bas de la page.
const CONTROL_MARK_MM = 100;
const CONTROL_MARK_FROM_BOTTOM_MM = 15;
const CONTROL_TICK_MM = 2;
const CONTROL_LABEL_SIZE_MM = 2.5;

// Le dossier des polices, à côté de src et de dist : ce module est à la même profondeur dans les
// deux.
const FONTS_DIRECTORY = new URL('../../fonts/', import.meta.url);

// Ce que l'utilisateur choisit à l'étape 5 (SPECS § 2.3) : les pièces à exporter, les repères à
// imprimer, et la langue des textes imprimés, celle de l'aperçu.
export type ExportOptions = {
  pieces: Surface[];
  cutMarks: boolean;
  foldMarks: boolean;
  controlMark: boolean;
  language: InterfaceLanguage;
};

// Ce que le PDF montre en plus du projet : les dessins de la bibliothèque commune, et les
// visuels déposés, en PNG, par nom de fichier.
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

// Le repère de contrôle, centré en bas de la page, avec sa légende.
function drawControlMark(document: PDFKit.PDFDocument): void {
  const left = (A4_WIDTH_MM - CONTROL_MARK_MM) / 2;
  const right = left + CONTROL_MARK_MM;
  const y = A4_HEIGHT_MM - CONTROL_MARK_FROM_BOTTOM_MM;
  document
    .moveTo(left, y)
    .lineTo(right, y)
    .moveTo(left, y - CONTROL_TICK_MM)
    .lineTo(left, y + CONTROL_TICK_MM)
    .moveTo(right, y - CONTROL_TICK_MM)
    .lineTo(right, y + CONTROL_TICK_MM)
    .lineWidth(0.1)
    .strokeColor('#000000')
    .stroke();
  document
    .font('Helvetica')
    .fontSize(CONTROL_LABEL_SIZE_MM)
    .fillColor('#000000')
    .text(`${CONTROL_MARK_MM} mm`, left, y + CONTROL_TICK_MM + 1, {
      width: CONTROL_MARK_MM,
      align: 'center',
      lineBreak: false,
    });
}

// Compose le PDF d'un projet (diagramme de séquence, composePdf) : chaque pièce choisie au
// milieu de sa page A4, à sa cote, dans les polices de son jeu typographique.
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
  for (const piece of options.pieces) {
    document.addPage();
    // tout se dessine en millimètres, comme dans l'aperçu
    document.save().scale(POINTS_PER_MM);
    const size = pieceSizeMm(project, piece);
    document.save();
    document.translate(
      (A4_WIDTH_MM - size.widthMm) / 2,
      (A4_HEIGHT_MM - size.heightMm) / 2,
    );
    drawPiece(document, project, piece, context);
    document.restore();
    if (options.controlMark) {
      drawControlMark(document);
    }
    document.restore();
  }
  document.end();
  return written;
}
