import { describe, expect, it } from 'vitest';
import {
  foldsMm,
  hubHoles,
  jcardLengthMm,
  jcardPanels,
  panelOf,
  type JcardShape,
} from './jcard-shape';

// Une J-card de 3 volets à rabat standard, celle d'un nouveau projet ; chaque test ne change
// que ce qui compte pour lui.
function shapeOf(changes: Partial<JcardShape> = {}): JcardShape {
  return {
    insertType: 'jcard',
    flapType: 'standard',
    panelCount: 3,
    ...changes,
  };
}

// La nature et la longueur de chaque volet, de haut en bas.
function panelsOf(shape: JcardShape): string[] {
  return jcardPanels(shape).map(
    (panel) => `${panel.kind} ${panel.lengthMm.toFixed(4)}`,
  );
}

describe('La forme de la J-card dépliée', () => {
  it('déplie une J-card de 3 volets : façade, dos et rabat standard, 104 mm', () => {
    const shape = shapeOf();

    expect(panelsOf(shape)).toEqual([
      'front 65.0000',
      'spine 12.5000',
      'flap 26.5000',
    ]);
    expect(jcardLengthMm(shape)).toBe(104);
    expect(foldsMm(jcardPanels(shape))).toEqual([65, 77.5]);
  });

  it('mesure 90,2 mm avec un rabat court', () => {
    expect(jcardLengthMm(shapeOf({ flapType: 'short' }))).toBeCloseTo(90.2, 4);
  });

  it('ajoute les volets intérieurs au-dessus de la façade, chacun 1/16" plus étroit que le précédent', () => {
    const shape = shapeOf({ panelCount: 5 });

    expect(panelsOf(shape)).toEqual([
      'inner 61.8250',
      'inner 63.4125',
      'front 65.0000',
      'spine 12.5000',
      'flap 26.5000',
    ]);
    expect(jcardLengthMm(shapeOf({ panelCount: 4 }))).toBeCloseTo(167.4125, 4);
    expect(jcardLengthMm(shape)).toBeCloseTo(229.2375, 4);
  });

  it('plie la J-card entre deux volets', () => {
    const folds = foldsMm(jcardPanels(shapeOf({ panelCount: 4 })));

    expect(folds).toHaveLength(3);
    expect(folds[0]).toBeCloseTo(63.4125, 4);
    expect(folds[1]).toBeCloseTo(128.4125, 4);
    expect(folds[2]).toBeCloseTo(140.9125, 4);
  });

  it('déplie une U-card : un dos plein, à la taille de la façade, à la place du rabat', () => {
    const shape = shapeOf({ insertType: 'ucard' });

    expect(panelsOf(shape)).toEqual([
      'front 65.0000',
      'spine 12.5000',
      'back 65.0000',
    ]);
    expect(jcardLengthMm(shape)).toBe(142.5);
    expect(
      jcardLengthMm(shapeOf({ insertType: 'ucard', panelCount: 5 })),
    ).toBeCloseTo(267.7375, 4);
  });

  it('ignore le rabat d’une U-card', () => {
    expect(
      jcardLengthMm(shapeOf({ insertType: 'ucard', flapType: 'short' })),
    ).toBe(142.5);
  });
});

describe('Les trous d’une U-card', () => {
  it('sont percés dans le dos plein, à 34,9 mm du pli du dos et à 42,9 mm l’un de l’autre, centrés sur la largeur', () => {
    const holes = hubHoles(jcardPanels(shapeOf({ insertType: 'ucard' })));

    expect(holes).toHaveLength(2);
    // le dos plein commence au pli de 77,5 mm
    expect(holes[0].centerYMm).toBeCloseTo(112.425, 4);
    expect(holes[1].centerYMm).toBeCloseTo(112.425, 4);
    expect(holes[0].centerXMm).toBeCloseTo(29.31875, 4);
    expect(holes[1].centerXMm).toBeCloseTo(72.18125, 4);
  });

  it('suivent le dos plein quand des volets s’ajoutent au-dessus de la façade', () => {
    const holes = hubHoles(
      jcardPanels(shapeOf({ insertType: 'ucard', panelCount: 4 })),
    );

    expect(holes[0].centerYMm).toBeCloseTo(63.4125 + 112.425, 4);
  });

  it('n’existent pas sur une J-card', () => {
    expect(hubHoles(jcardPanels(shapeOf()))).toEqual([]);
  });
});

describe('Le volet d’un élément', () => {
  it('est celui qui contient le milieu de son cadre', () => {
    const panels = jcardPanels(shapeOf());

    expect(panelOf({ posYMm: 30, heightMm: 9 }, panels)?.kind).toBe('front');
    expect(panelOf({ posYMm: 68.75, heightMm: 5 }, panels)?.kind).toBe('spine');
    expect(panelOf({ posYMm: 80.5, heightMm: 20 }, panels)?.kind).toBe('flap');
  });

  it('n’existe pas pour un élément sorti de la J-card', () => {
    expect(
      panelOf({ posYMm: 120, heightMm: 9 }, jcardPanels(shapeOf())),
    ).toBeUndefined();
  });
});
