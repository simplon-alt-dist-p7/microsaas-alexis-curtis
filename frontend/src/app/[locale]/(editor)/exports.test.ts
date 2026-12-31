import { describe, expect, it } from 'vitest';
import { jcardWeightOf, pageCountOf, type Layout } from './exports';

describe('Le grammage conseillé de la J-card', () => {
  it('conseille 200 à 250 g/m² de cartonné jusqu’à 4 volets', () => {
    // Agir et vérifier
    expect(jcardWeightOf('cardstock', 3)).toBe('200-250');
    expect(jcardWeightOf('cardstock', 4)).toBe('200-250');
  });

  it('plafonne le grammage à 200 g/m² à 5 volets', () => {
    // Agir et vérifier
    expect(jcardWeightOf('cardstock', 5)).toBe('200');
    expect(jcardWeightOf('photo', 5)).toBe('180-200');
  });

  it('garde le grammage du papier ordinaire, sous le plafond, à 5 volets', () => {
    // Agir et vérifier
    expect(jcardWeightOf('plain', 5)).toBe('80-120');
  });
});

describe('Les pages du PDF', () => {
  it('compte une page par feuille, et une de plus par feuille imprimée au dos', () => {
    // Préparer
    const placement = {
      piece: 'jcard_front',
      xMm: 46.25,
      yMm: 5,
      widthMm: 117.5,
      heightMm: 120,
      rotationDegrees: 0,
    } as const;
    const layout: Layout = {
      sheets: [
        { support: 'cardstock', front: [placement], back: [placement] },
        { support: 'vinyl', front: [placement], back: [] },
      ],
      passCount: 3,
      misalignmentRisk: true,
    };

    // Agir et vérifier
    expect(pageCountOf(layout)).toBe(3);
  });
});
