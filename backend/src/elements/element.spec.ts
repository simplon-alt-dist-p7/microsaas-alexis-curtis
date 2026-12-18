import { describe, expect, it } from 'vitest';
import { LinkedBlock, roundToHundredthMm, type Surface } from './element.js';

// Un bloc titre posé sur cet emplacement, à cette ordonnée.
function titleBlockAt(surface: Surface, posYMm: number): LinkedBlock {
  return new LinkedBlock(
    {
      number: 1,
      surface,
      posXMm: 5.9,
      posYMm,
      widthMm: 89.6,
      heightMm: 9,
      rotationDegrees: 0,
      stackRank: 1,
    },
    'title',
  );
}

describe('Un élément', () => {
  it('se déplace', () => {
    const element = titleBlockAt('jcard_front', 30);

    element.moveTo(10, 40);

    expect(element.posXMm).toBe(10);
    expect(element.posYMm).toBe(40);
  });

  it('refuse une position hors de son emplacement, sans bouger', () => {
    const element = titleBlockAt('jcard_front', 30);

    expect(() => element.moveTo(5.9, -1)).toThrow(RangeError);
    expect(element.posYMm).toBe(30);
  });

  it('sait s’il est sur la J-card, au recto ou au verso, ou sur une étiquette', () => {
    expect(titleBlockAt('jcard_front', 30).isOnJcard()).toBe(true);
    expect(titleBlockAt('jcard_back', 30).isOnJcard()).toBe(true);
    expect(titleBlockAt('label_a', 10).isOnJcard()).toBe(false);
  });
});

describe('Une cote', () => {
  it('se garde au centième de millimètre, comme en base', () => {
    expect(roundToHundredthMm(155.2375)).toBe(155.24);
    expect(roundToHundredthMm(30.0025)).toBe(30);
  });

  it('ne devient pas négative pour un écart de calcul', () => {
    expect(roundToHundredthMm(63.41 - 63.4125)).toBe(0);
  });
});
