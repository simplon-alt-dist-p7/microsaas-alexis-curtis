import { describe, expect, it } from 'vitest';
import { NUIT_BLANCHE } from '../../fixtures';
import { frameOnFront, sizeWithinFront } from './new-element-frame';

describe('Le cadre d’un nouvel élément', () => {
  it('se pose au milieu de la façade, sous les volets intérieurs', () => {
    expect(frameOnFront(NUIT_BLANCHE, 60, 10)).toEqual({
      posXMm: 20.75,
      posYMm: 27.5,
      widthMm: 60,
      heightMm: 10,
      rotationDegrees: 0,
    });
    // 4 volets : la façade commence à 63,4125 mm, arrondi au centième
    expect(
      frameOnFront({ ...NUIT_BLANCHE, panelCount: 4 }, 60, 10),
    ).toMatchObject({ posYMm: 90.91 });
  });

  it('garde la taille d’un dessin qui tient dans la façade, à 3 mm de ses bords', () => {
    expect(sizeWithinFront(NUIT_BLANCHE, 20, 19.02)).toEqual({
      widthMm: 20,
      heightMm: 19.02,
    });
  });

  it('réduit un dessin trop large à la largeur de la façade moins 2 × 3 mm, ses proportions gardées', () => {
    // 191 mm de large : réduit de moitié, à 95,5 mm
    expect(sizeWithinFront(NUIT_BLANCHE, 191, 10)).toEqual({
      widthMm: 95.5,
      heightMm: 5,
    });
  });

  it('réduit un dessin trop haut à la hauteur de la façade moins 2 × 3 mm', () => {
    expect(sizeWithinFront(NUIT_BLANCHE, 101.5, 65)).toEqual({
      widthMm: 92.13,
      heightMm: 59,
    });
  });
});
