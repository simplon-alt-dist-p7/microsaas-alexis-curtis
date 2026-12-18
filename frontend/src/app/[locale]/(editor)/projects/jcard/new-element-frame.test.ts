import { describe, expect, it } from 'vitest';
import { NUIT_BLANCHE } from '../../fixtures';
import type { Project } from '../../project';
import { newImageFrame, newTextFrame } from './new-element-frame';

// Le projet dont l'étiquette A a la fenêtre rectangulaire.
const SQUARE_WINDOW_A: Project = {
  ...NUIT_BLANCHE,
  stickers: [
    { side: 'A', backgroundColor: '#1A1C1B', windowShape: 'square' },
    { side: 'B', backgroundColor: '#1A1C1B', windowShape: 'round' },
  ],
};

describe('Le cadre d’un nouveau texte', () => {
  it('se pose au milieu de la façade, sous les volets intérieurs', () => {
    expect(newTextFrame(NUIT_BLANCHE, 'jcard_front')).toEqual({
      posXMm: 20.75,
      posYMm: 27.5,
      widthMm: 60,
      heightMm: 10,
      rotationDegrees: 0,
    });
    // au verso aussi ; en 4 volets, la façade commence à 63,4125 mm, arrondi au centième
    expect(
      newTextFrame({ ...NUIT_BLANCHE, panelCount: 4 }, 'jcard_back'),
    ).toMatchObject({ posYMm: 90.91 });
  });

  it('se pose sur une étiquette au-dessus de la fenêtre, à 3 mm de ses bords', () => {
    // fenêtre arrondie, de 15,3 mm du haut : (15,3 − 6) / 2 = 4,65 mm
    expect(newTextFrame(NUIT_BLANCHE, 'label_b')).toEqual({
      posXMm: 14.45,
      posYMm: 4.65,
      widthMm: 60,
      heightMm: 6,
      rotationDegrees: 0,
    });
    // fenêtre rectangulaire, de 15,21 mm du haut, sur une étiquette de 88,56 mm de large
    expect(newTextFrame(SQUARE_WINDOW_A, 'label_a')).toMatchObject({
      posXMm: 14.28,
      posYMm: 4.61,
    });
  });
});

describe('Le cadre d’une nouvelle image', () => {
  it('garde la taille d’un dessin qui tient dans la façade, à 3 mm de ses bords', () => {
    expect(newImageFrame(NUIT_BLANCHE, 'jcard_front', 20, 19.02)).toEqual({
      posXMm: 40.75,
      posYMm: 22.99,
      widthMm: 20,
      heightMm: 19.02,
      rotationDegrees: 0,
    });
  });

  it('réduit un dessin trop large à la largeur de la façade moins 2 × 3 mm, ses proportions gardées', () => {
    // 191 mm de large : réduit de moitié, à 95,5 mm
    expect(newImageFrame(NUIT_BLANCHE, 'jcard_front', 191, 10)).toMatchObject({
      widthMm: 95.5,
      heightMm: 5,
    });
  });

  it('réduit un dessin trop haut à la hauteur de la façade moins 2 × 3 mm', () => {
    expect(newImageFrame(NUIT_BLANCHE, 'jcard_front', 101.5, 65)).toMatchObject(
      { widthMm: 92.13, heightMm: 59 },
    );
  });

  it('se pose au milieu d’une étiquette, réduite pour y tenir à 3 mm de ses bords', () => {
    // le grain de la façade (101,5 × 65 mm), réduit à la hauteur de l'étiquette moins 2 × 3 mm :
    // 34,92 mm, et 101,5 × 34,92 / 65 = 54,53 mm de large, centrés sur les 88,9 mm de l'étiquette
    expect(newImageFrame(NUIT_BLANCHE, 'label_a', 101.5, 65)).toEqual({
      posXMm: 17.19,
      posYMm: 3,
      widthMm: 54.53,
      heightMm: 34.92,
      rotationDegrees: 0,
    });
  });
});
