import { describe, expect, it } from 'vitest';
import { PRINTED_TEXTS } from './printed-texts.js';

describe('Les textes imprimés', () => {
  it('nomment la face, en français et en anglais', () => {
    expect(PRINTED_TEXTS.fr.sideHeading('A')).toBe('Face A');
    expect(PRINTED_TEXTS.en.sideHeading('B')).toBe('Side B');
  });

  it('comptent les titres d’une face comme l’aperçu : aucun, un, plusieurs', () => {
    expect(PRINTED_TEXTS.fr.sideDuration(0, '0:00')).toBe('Aucun titre · 0:00');
    expect(PRINTED_TEXTS.fr.sideDuration(1, '7:29')).toBe('1 titre · 7:29');
    expect(PRINTED_TEXTS.fr.sideDuration(5, '20:44')).toBe('5 titres · 20:44');
    expect(PRINTED_TEXTS.en.sideDuration(0, '0:00')).toBe('No tracks · 0:00');
    expect(PRINTED_TEXTS.en.sideDuration(1, '7:29')).toBe('1 track · 7:29');
    expect(PRINTED_TEXTS.en.sideDuration(5, '20:44')).toBe('5 tracks · 20:44');
  });
});
