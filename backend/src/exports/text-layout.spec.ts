import { describe, expect, it } from 'vitest';
import { inStyleCase, layoutLines, type MeasureText } from './text-layout.js';
import type { TextStyle } from './text-styles.js';

// Un style d'essai : une ligne prend deux fois la taille du texte ; les lettres montent à 0,8
// et descendent à 0,2 de la taille. Les cas sont ceux de l'aperçu (frontend/…/jcard-layout.test.ts).
const STYLE: TextStyle = {
  fontFile: 'essai.ttf',
  fontInstance: null,
  letterSpacingEm: 0,
  lineHeightRatio: 2,
  ascenderEm: 0.8,
  descenderEm: -0.2,
  uppercase: false,
};

// Une police à chasse fixe : chaque caractère fait 0,6 de la taille.
const measureMonospace: MeasureText = (text) => [...text].length * 0.6;

const FRAME = { posXMm: 10, posYMm: 20, widthMm: 60, heightMm: 8 };

function line(start: string, end: string | null = null) {
  return { key: start, start, end };
}

describe('La mise en page du texte d’un élément', () => {
  it('prend la taille de son cadre : sa hauteur, partagée entre ses lignes', () => {
    const placed = layoutLines(
      FRAME,
      [line('NUIT'), line('BLANCHE')],
      STYLE,
      measureMonospace,
    );

    // 8 mm pour deux lignes, chacune deux fois haute comme le texte
    expect(placed.map((each) => each.size)).toEqual([2, 2]);
  });

  it('réduit la taille quand une ligne dépasse la largeur du cadre', () => {
    // dix caractères : 6 fois la taille, pour 6 mm de large
    const [placed] = layoutLines(
      { ...FRAME, widthMm: 6 },
      [line('ABCDEFGHIJ')],
      STYLE,
      measureMonospace,
    );

    expect(placed.size).toBe(1);
  });

  it('compte l’espacement des lettres dans la largeur, entre les lettres seulement', () => {
    // cinq lettres (3 fois la taille) et quatre espaces de 0,1 : 3,4 fois la taille
    const [placed] = layoutLines(
      { ...FRAME, widthMm: 3.4, heightMm: 100 },
      [line('ABCDE')],
      { ...STYLE, letterSpacingEm: 0.1 },
      measureMonospace,
    );

    expect(placed.size).toBeCloseTo(1);
    expect(placed.letterSpacing).toBeCloseTo(0.1);
  });

  it('cale la fin d’une ligne sur le bord droit du cadre, la durée d’un titre par exemple', () => {
    const [placed] = layoutLines(
      FRAME,
      [line('01  CEREMONY', '4:23')],
      STYLE,
      measureMonospace,
    );

    // une ligne dans 8 mm : taille 4 ; « 4:23 » fait 4 × 0,6 × 4 = 9,6 mm, calés sur le bord
    // droit du cadre, à 70 mm
    expect(placed.start).toEqual({ text: '01  CEREMONY', x: 10 });
    expect(placed.end?.text).toBe('4:23');
    expect(placed.end?.x).toBeCloseTo(60.4);
  });

  it('garde au moins un espace entre le début et la fin d’une ligne', () => {
    // 3 caractères, un espace d'une taille, 2 caractères : 4 fois la taille, pour 4 mm
    const [placed] = layoutLines(
      { ...FRAME, widthMm: 4 },
      [line('ABC', 'DE')],
      STYLE,
      measureMonospace,
    );

    expect(placed.size).toBeCloseTo(1);
  });

  it('pose chaque ligne sur sa ligne de base, l’une sous l’autre', () => {
    const placed = layoutLines(
      FRAME,
      [line('NUIT'), line('BLANCHE')],
      STYLE,
      measureMonospace,
    );

    // taille 2, lignes de 4 mm : les lettres (2 mm) au milieu de la ligne, base à 0,8 × 2 du haut
    expect(placed.map((each) => each.baseline)).toEqual([22.6, 26.6]);
  });

  it('ne place rien pour un élément sans ligne, des mentions vides par exemple', () => {
    expect(layoutLines(FRAME, [], STYLE, measureMonospace)).toEqual([]);
  });
});

describe('La casse d’un style', () => {
  it('écrit en capitales, dans la langue de l’export, un style qui le demande', () => {
    const lines = [line('Été', '4:23')];

    expect(inStyleCase(lines, { ...STYLE, uppercase: true }, 'fr')).toEqual([
      { key: 'Été', start: 'ÉTÉ', end: '4:23' },
    ]);
    expect(inStyleCase(lines, STYLE, 'fr')).toBe(lines);
  });
});
