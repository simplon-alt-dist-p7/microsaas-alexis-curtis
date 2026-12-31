import { describe, expect, it } from 'vitest';
import { NUIT_BLANCHE } from '../../fixtures';
import { STICKER_OUTLINES, stickerOfSide, stickerOn } from './sticker-shape';

describe('Les deux gabarits d’étiquette', () => {
  it('ont les cotes de SPECS, les mêmes que celles de l’API', () => {
    expect(STICKER_OUTLINES.round).toMatchObject({
      widthMm: 88.9,
      heightMm: 40.92,
      window: { widthMm: 58.1, heightMm: 16.1 },
    });
    expect(STICKER_OUTLINES.square).toMatchObject({
      widthMm: 88.56,
      heightMm: 40.25,
      window: { widthMm: 61.35, heightMm: 15.67 },
    });
  });

  it('centrent la fenêtre sur la largeur', () => {
    for (const outline of Object.values(STICKER_OUTLINES)) {
      const { leftMm, widthMm } = outline.window;
      expect(leftMm + widthMm / 2).toBeCloseTo(outline.widthMm / 2, 6);
    }
  });

  it('arrondissent les bouts de la fenêtre ovale sur toute sa hauteur', () => {
    const { heightMm, radiusYMm } = STICKER_OUTLINES.round.window;
    expect(radiusYMm * 2).toBeCloseTo(heightMm, 6);
  });
});

describe('L’étiquette d’un emplacement', () => {
  it('est celle de sa face, et aucune pour la J-card', () => {
    expect(stickerOn(NUIT_BLANCHE, 'label_a')?.side).toBe('A');
    expect(stickerOn(NUIT_BLANCHE, 'label_b')?.side).toBe('B');
    expect(stickerOn(NUIT_BLANCHE, 'jcard_front')).toBeUndefined();
    expect(stickerOfSide(NUIT_BLANCHE, 'B').windowShape).toBe('round');
  });
});
