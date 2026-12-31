import { describe, expect, it } from 'vitest';
import {
  foldsMm,
  hubHoles,
  innerPanelsLengthMm,
  jcardLengthMm,
  jcardPanels,
  type JcardShape,
} from './jcard-shape.js';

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

// Une J-card de 3 volets à rabat standard ; chaque test ne change que ce qui compte pour lui.
function shapeOf(changes: Partial<JcardShape> = {}): JcardShape {
  return {
    insertType: 'jcard',
    flapType: 'standard',
    panelCount: 3,
    ...changes,
  };
}

// Les mêmes longueurs que les tests du front (jcard-shape.test.ts) : l'aperçu et le domaine
// suivent les mêmes cotes.
describe('Les volets de la J-card dépliée', () => {
  it('mesurent 104 mm en 3 volets, pliés à 65 et 77,5 mm', () => {
    expect(jcardLengthMm(shapeOf())).toBe(104);
    expect(foldsMm(jcardPanels(shapeOf()))).toEqual([65, 77.5]);
  });

  it('mesurent 90,2 mm avec un rabat court et 229,2 mm en 5 volets', () => {
    expect(jcardLengthMm(shapeOf({ flapType: 'short' }))).toBeCloseTo(90.2, 4);
    expect(jcardLengthMm(shapeOf({ panelCount: 5 }))).toBeCloseTo(229.2375, 4);
  });

  it('remplacent le rabat d’une U-card par un dos plein, percé de deux trous', () => {
    const panels = jcardPanels(shapeOf({ insertType: 'ucard' }));

    expect(jcardLengthMm(shapeOf({ insertType: 'ucard' }))).toBe(142.5);
    expect(hubHoles(panels)).toHaveLength(2);
    expect(hubHoles(panels)[0].centerYMm).toBeCloseTo(112.425, 4);
    expect(hubHoles(jcardPanels(shapeOf()))).toEqual([]);
  });
});
