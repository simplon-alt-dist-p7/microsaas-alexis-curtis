import { describe, expect, it } from 'vitest';
import { BACKGROUND_PALETTES } from './palettes';

// La luminance relative d'une couleur #RRGGBB, selon la formule des WCAG 2.1.
function relativeLuminance(color: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(color.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// Le contraste entre deux couleurs, de 1:1 à 21:1.
function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [
    relativeLuminance(first),
    relativeLuminance(second),
  ].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Les palettes des couleurs de fond', () => {
  it('mesure un contraste comme les WCAG', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });

  it.each(BACKGROUND_PALETTES)(
    'garde le texte lisible sur le fond $name (4,5:1 au moins)',
    ({ colors }) => {
      expect(
        contrastRatio(colors.primary, colors.secondary),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(BACKGROUND_PALETTES)(
    'garde l’accent visible sur le fond $name (3:1 au moins)',
    ({ colors }) => {
      expect(
        contrastRatio(colors.primary, colors.accent),
      ).toBeGreaterThanOrEqual(3);
    },
  );

  it('propose cinq fonds différents', () => {
    const backgrounds = BACKGROUND_PALETTES.map(({ colors }) => colors.primary);

    expect(new Set(backgrounds).size).toBe(5);
  });
});
