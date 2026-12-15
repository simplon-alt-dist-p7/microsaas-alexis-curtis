import { describe, expect, it } from 'vitest';
import { formatDuration, parseDuration } from './duration';

describe("L'écriture d'une durée", () => {
  it('écrit les minutes et les secondes, sur deux chiffres', () => {
    expect(formatDuration(2752)).toBe('45:52');
    expect(formatDuration(65)).toBe('1:05');
  });

  it('garde les minutes au-delà d’une heure, comme sur une cassette C90', () => {
    expect(formatDuration(5400)).toBe('90:00');
  });

  it('écrit une liste vide', () => {
    expect(formatDuration(0)).toBe('0:00');
  });
});

describe("La lecture d'une durée saisie", () => {
  it('lit les minutes et les secondes', () => {
    expect(parseDuration('4:23')).toBe(263);
    expect(parseDuration('45:00')).toBe(2700);
  });

  it('accepte les minutes au-delà d’une heure et les espaces autour', () => {
    expect(parseDuration('120:00')).toBe(7200);
    expect(parseDuration(' 4:23 ')).toBe(263);
  });

  it('lit une durée nulle, que le formulaire refuse ensuite', () => {
    expect(parseDuration('0:00')).toBe(0);
  });

  it('refuse une durée mal écrite', () => {
    expect(parseDuration('4:7')).toBeNull();
    expect(parseDuration('4:60')).toBeNull();
    expect(parseDuration('263')).toBeNull();
    expect(parseDuration('4.23')).toBeNull();
    expect(parseDuration('')).toBeNull();
  });
});
