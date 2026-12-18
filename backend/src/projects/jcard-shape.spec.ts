import { describe, expect, it } from 'vitest';
import { innerPanelsLengthMm } from './jcard-shape.js';

// Les volets intérieurs d'une J-card : chacun 1/16" (1,5875 mm) plus étroit que le précédent,
// en partant de la façade de 65 mm.
describe('Les volets intérieurs de la J-card', () => {
  it("n'existent pas en 3 volets", () => {
    expect(innerPanelsLengthMm(3)).toBe(0);
  });

  it('font 63,4 mm en 4 volets : un volet 1/16" plus étroit que la façade', () => {
    expect(innerPanelsLengthMm(4)).toBeCloseTo(63.4125, 4);
  });

  it('font 125,2 mm en 5 volets : un second volet, plus étroit encore', () => {
    expect(innerPanelsLengthMm(5)).toBeCloseTo(63.4125 + 61.825, 4);
  });
});
