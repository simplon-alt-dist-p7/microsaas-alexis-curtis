// La mise en page du texte d'un élément de la J-card. L'aperçu et le PDF suivent les mêmes
// règles, pour que l'impression soit identique à l'écran : la taille du texte vient de son
// cadre, et une ligne ne se coupe jamais d'elle-même (une ligne de texte = une ligne de la
// donnée : un morceau, une ligne du titre imprimé).

import type { TypeSet } from '../../project';

// Un style de texte d'un jeu typographique. Les longueurs sont des fractions de la taille.
export type TextStyle = {
  // la police de l'interface, par sa variable CSS (next/font), et sa graisse
  fontVariable: string;
  fontWeight: number;
  letterSpacingEm: number;
  // la hauteur d'une ligne
  lineHeightRatio: number;
  // le haut et le bas des lettres, lus dans le fichier de la police (table hhea)
  ascenderEm: number;
  descenderEm: number;
  // le style écrit tout en capitales
  uppercase: boolean;
};

// Les trois jeux typographiques : une police pour le titre, une autre pour le reste. Chaque
// police est sous licence libre (OFL) et servie par l'interface (src/app/[locale]/layout.tsx).
export const TYPE_SET_STYLES: Record<
  TypeSet,
  { title: TextStyle; text: TextStyle }
> = {
  // Sombre (maquette D04) : Inter ExtraBold et JetBrains Mono, tout en capitales.
  dark: {
    title: {
      fontVariable: '--font-inter',
      fontWeight: 800,
      letterSpacingEm: -0.04,
      lineHeightRatio: 1,
      ascenderEm: 1984 / 2048,
      descenderEm: -494 / 2048,
      uppercase: true,
    },
    text: {
      fontVariable: '--font-jetbrains-mono',
      fontWeight: 400,
      letterSpacingEm: 0.1,
      lineHeightRatio: 1.7,
      ascenderEm: 1.02,
      descenderEm: -0.3,
      uppercase: true,
    },
  },
  // Blanc : Instrument Sans SemiBold et IBM Plex Mono, en casse normale.
  white: {
    title: {
      fontVariable: '--font-instrument-sans',
      fontWeight: 600,
      letterSpacingEm: -0.03,
      lineHeightRatio: 1,
      ascenderEm: 0.97,
      descenderEm: -0.25,
      uppercase: false,
    },
    text: {
      fontVariable: '--font-ibm-plex-mono',
      fontWeight: 400,
      letterSpacingEm: 0,
      lineHeightRatio: 1.6,
      ascenderEm: 1.025,
      descenderEm: -0.275,
      uppercase: false,
    },
  },
  // Vermillon : Anton, en capitales, et Courier Prime, en casse normale.
  vermilion: {
    title: {
      fontVariable: '--font-anton',
      fontWeight: 400,
      letterSpacingEm: 0.01,
      lineHeightRatio: 1,
      ascenderEm: 2409 / 2048,
      descenderEm: -674 / 2048,
      uppercase: true,
    },
    text: {
      fontVariable: '--font-courier-prime',
      fontWeight: 400,
      letterSpacingEm: 0,
      lineHeightRatio: 1.5,
      ascenderEm: 1600 / 2048,
      descenderEm: -700 / 2048,
      uppercase: false,
    },
  },
};

// La largeur d'un texte pour une taille de 1, sans l'espacement des lettres. Le navigateur la
// mesure avec sa police ; les tests, avec une police à chasse fixe.
export type MeasureText = (text: string, style: TextStyle) => number;

// Une ligne d'un élément : son début, et une fin calée à droite (la durée d'un titre), ou rien.
export type TextLine = { key: string; start: string; end: string | null };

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

// La largeur d'un texte pour une taille de 1, espacement des lettres compris : il se place
// entre les lettres, pas après la dernière.
function widthEm(text: string, style: TextStyle, measure: MeasureText): number {
  if (text === '') {
    return 0;
  }
  const letterCount = [...text].length;
  return measure(text, style) + (letterCount - 1) * style.letterSpacingEm;
}

// Place les lignes d'un élément dans son cadre. La taille est la hauteur du cadre partagée
// entre ses lignes, réduite si une ligne dépasse sa largeur ; toutes les lignes d'un élément
// ont la même taille.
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
