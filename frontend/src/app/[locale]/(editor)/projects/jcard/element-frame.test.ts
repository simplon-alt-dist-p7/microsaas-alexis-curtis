import { describe, expect, it } from 'vitest';
import {
  parseDegrees,
  parseMillimetres,
  roundToHundredth,
  turnedBy,
} from './element-frame';

describe('Une cote saisie', () => {
  it('se lit avec une virgule ou un point, avec ou sans son unité', () => {
    expect(parseMillimetres('12,5')).toBe(12.5);
    expect(parseMillimetres('12.5 mm')).toBe(12.5);
    expect(parseMillimetres('12,5\u00a0mm')).toBe(12.5);
    expect(parseMillimetres('30')).toBe(30);
    expect(parseMillimetres('0,05')).toBe(0.05);
  });

  it('ne se lit pas au-delà du centième, négative ou sans chiffre', () => {
    expect(parseMillimetres('12,345')).toBeNull();
    expect(parseMillimetres('-3')).toBeNull();
    expect(parseMillimetres('abc')).toBeNull();
    expect(parseMillimetres('')).toBeNull();
  });
});

describe('Un angle saisi', () => {
  it('se lit avec ou sans le signe des degrés', () => {
    expect(parseDegrees('90°')).toBe(90);
    expect(parseDegrees('359,99')).toBe(359.99);
    expect(parseDegrees('quart')).toBeNull();
  });
});

describe('Un quart de tour', () => {
  it('fait pivoter un élément de 90°, dans un sens ou dans l’autre', () => {
    expect(turnedBy(0, 90)).toBe(90);
    expect(turnedBy(0, -90)).toBe(270);
  });

  it('ramène l’angle entre 0 et 360°', () => {
    expect(turnedBy(270, 90)).toBe(0);
    expect(turnedBy(45.5, -90)).toBe(315.5);
  });
});

describe('Une cote calculée', () => {
  it('s’arrondit au centième, comme l’API la garde', () => {
    expect(roundToHundredth(63.4125 + 27.5)).toBe(90.91);
    expect(roundToHundredth(0.1 + 0.2)).toBe(0.3);
  });
});
