import { describe, expect, it } from 'vitest';
import { isInterfaceLanguage } from './interface-language.js';

describe("Les langues de l'interface", () => {
  it('reconnaît le français et l’anglais', () => {
    expect(isInterfaceLanguage('fr')).toBe(true);
    expect(isInterfaceLanguage('en')).toBe(true);
  });

  it('refuse toute autre langue', () => {
    expect(isInterfaceLanguage('de')).toBe(false);
    expect(isInterfaceLanguage('FR')).toBe(false);
  });
});
