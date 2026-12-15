import { describe, expect, it } from 'vitest';
import { formatDuration } from './duration';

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
