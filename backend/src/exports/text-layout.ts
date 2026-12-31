import type { TextLine } from '../elements/printed-lines.js';
import type { TextStyle } from './text-styles.js';

// La mise en page du texte d'un élément, la même que celle de l'aperçu
// (frontend/…/jcard-layout.ts) : la taille du texte vient de son cadre, et une ligne ne se coupe
// jamais d'elle-même.

// La largeur d'un texte pour une taille de 1, sans l'espacement des lettres : le PDF la mesure
// dans le fichier de la police, l'aperçu avec le navigateur.
export type MeasureText = (text: string, style: TextStyle) => number;

export type PlacedText = { text: string; x: number };

// Une ligne placée, en millimètres : sa taille, sa ligne de base, son début et sa fin.
export type PlacedLine = {
  key: string;
  start: PlacedText;
  end: PlacedText | null;
  baseline: number;
  size: number;
  letterSpacing: number;
};

type Frame = {
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
};

// Entre le début et la fin d'une ligne, un espace d'au moins une fois la taille.
const MIN_GAP_EM = 1;

// La largeur d'un texte pour une taille de 1, espacement des lettres compris : il se place entre
// les lettres, pas après la dernière.
function widthEm(text: string, style: TextStyle, measure: MeasureText): number {
  if (text === '') {
    return 0;
  }
  const letterCount = [...text].length;
  return measure(text, style) + (letterCount - 1) * style.letterSpacingEm;
}

// Place les lignes d'un élément dans son cadre. La taille est la hauteur du cadre partagée entre
// ses lignes, réduite si une ligne dépasse sa largeur ; toutes les lignes d'un élément ont la
// même taille.
export function layoutLines(
  frame: Frame,
  lines: TextLine[],
  style: TextStyle,
  measure: MeasureText,
): PlacedLine[] {
  // des mentions vides, par exemple : rien à placer
  if (lines.length === 0) {
    return [];
  }
  let size = frame.heightMm / (lines.length * style.lineHeightRatio);
  for (const line of lines) {
    let lineWidthEm = widthEm(line.start, style, measure);
    if (line.end !== null) {
      lineWidthEm += MIN_GAP_EM + widthEm(line.end, style, measure);
    }
    if (lineWidthEm > 0) {
      size = Math.min(size, frame.widthMm / lineWidthEm);
    }
  }

  const lineHeight = size * style.lineHeightRatio;
  // les lettres au milieu de leur ligne
  const lettersHeight = size * (style.ascenderEm - style.descenderEm);
  const rightEdge = frame.posXMm + frame.widthMm;
  return lines.map((line, index) => ({
    key: line.key,
    start: { text: line.start, x: frame.posXMm },
    end:
      line.end === null
        ? null
        : {
            text: line.end,
            x: rightEdge - widthEm(line.end, style, measure) * size,
          },
    baseline:
      frame.posYMm +
      index * lineHeight +
      (lineHeight - lettersHeight) / 2 +
      size * style.ascenderEm,
    size,
    letterSpacing: size * style.letterSpacingEm,
  }));
}

// Les lignes en capitales, si le style l'écrit ainsi : la mesure porte sur le texte tel qu'il
// s'imprime, dans la langue de l'export.
export function inStyleCase(
  lines: TextLine[],
  style: TextStyle,
  language: string,
): TextLine[] {
  if (!style.uppercase) {
    return lines;
  }
  return lines.map((line) => ({
    key: line.key,
    start: line.start.toLocaleUpperCase(language),
    end: line.end === null ? null : line.end.toLocaleUpperCase(language),
  }));
}
