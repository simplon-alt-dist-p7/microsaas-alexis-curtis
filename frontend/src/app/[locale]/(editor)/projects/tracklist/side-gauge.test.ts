import { describe, expect, it } from 'vitest';
import { measureSide, overflowOfList } from './side-gauge';

// Une face de C60 dure 30 minutes.
const C60_SIDE_SECONDS = 1800;

function trackOf(durationSeconds: number, listeningSide: 'A' | 'B') {
  return { durationSeconds, listeningSide };
}

describe('La jauge d’une face', () => {
  it('additionne les durées des seuls titres de la face', () => {
    // Préparer
    const tracks = [trackOf(263, 'A'), trackOf(449, 'B'), trackOf(355, 'A')];

    // Agir
    const gauge = measureSide(tracks, 'A', C60_SIDE_SECONDS);

    // Vérifier
    expect(gauge.durationSeconds).toBe(618);
    expect(gauge.remainingSeconds).toBe(1182);
  });

  it('laisse de la place tant qu’il reste 5 minutes ou plus', () => {
    // Agir
    const gauge = measureSide([trackOf(1500, 'A')], 'A', C60_SIDE_SECONDS);

    // Vérifier
    expect(gauge.remainingSeconds).toBe(300);
    expect(gauge.state).toBe('room');
  });

  it('dit la face presque pleine à moins de 5 minutes de la fin', () => {
    // Agir
    const almostFull = measureSide([trackOf(1501, 'A')], 'A', C60_SIDE_SECONDS);
    const exactlyFull = measureSide(
      [trackOf(1800, 'A')],
      'A',
      C60_SIDE_SECONDS,
    );

    // Vérifier
    expect(almostFull.state).toBe('nearlyFull');
    expect(exactlyFull.state).toBe('nearlyFull');
    expect(exactlyFull.remainingSeconds).toBe(0);
  });

  it('signale un dépassement, même d’une seconde', () => {
    // Agir
    const gauge = measureSide([trackOf(1801, 'A')], 'A', C60_SIDE_SECONDS);

    // Vérifier
    expect(gauge.state).toBe('over');
    expect(gauge.remainingSeconds).toBe(-1);
  });

  it('mesure une face sans titre', () => {
    // Agir
    const gauge = measureSide([trackOf(263, 'A')], 'B', C60_SIDE_SECONDS);

    // Vérifier
    expect(gauge).toEqual({
      durationSeconds: 0,
      remainingSeconds: 1800,
      state: 'room',
    });
  });
});

describe('Le dépassement de toute la liste', () => {
  it('reste nul ou négatif tant que la liste tient sur les deux faces', () => {
    // Agir
    const fits = overflowOfList([trackOf(1800, 'A'), trackOf(1700, 'B')], 1800);
    const exactlyFull = overflowOfList(
      [trackOf(1800, 'A'), trackOf(1800, 'B')],
      1800,
    );

    // Vérifier
    expect(fits).toBe(-100);
    expect(exactlyFull).toBe(0);
  });

  it('compte les secondes de trop, quelle que soit la face des titres', () => {
    // Agir
    const overflow = overflowOfList(
      [trackOf(2000, 'A'), trackOf(1790, 'A'), trackOf(1, 'B')],
      1800,
    );

    // Vérifier
    expect(overflow).toBe(191);
  });
});
