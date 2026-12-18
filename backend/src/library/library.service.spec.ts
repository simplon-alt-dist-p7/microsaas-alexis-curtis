import { describe, expect, it } from 'vitest';
import { LibraryService } from './library.service.js';

describe('La bibliothèque commune', () => {
  const library = new LibraryService();

  it('propose trois formes, trois motifs et trois badges', () => {
    expect(library.items().map((item) => `${item.kind}:${item.name}`)).toEqual([
      'shape:bar',
      'shape:circle',
      'shape:star',
      'motif:stripes',
      'motif:halftone',
      'motif:grain',
      'badge:mixtape',
      'badge:side-a',
      'badge:side-b',
    ]);
  });

  it('lit dans chaque fichier sa taille en millimètres et son tracé', () => {
    const [bar] = library.items();

    expect(bar).toMatchObject({
      widthMm: 40,
      heightMm: 4,
      path: 'M0 0h40v4h-40z',
    });
    for (const item of library.items()) {
      expect(item.widthMm, item.name).toBeGreaterThan(0);
      expect(item.heightMm, item.name).toBeGreaterThan(0);
      expect(item.path, item.name).toMatch(/^M/);
    }
  });

  it('peint une forme et un badge dans l’accent de la palette, un motif dans la couleur du texte', () => {
    const colorOf = (name: string) =>
      library.items().find((item) => item.name === name)?.color;

    expect(colorOf('star')).toBe('accent');
    expect(colorOf('mixtape')).toBe('accent');
    expect(colorOf('grain')).toBe('secondary');
  });

  it('reconnaît un visuel de la bibliothèque, et rien d’autre', () => {
    expect(library.hasVisual('library/star')).toBe(true);
    expect(library.hasVisual('library/moon')).toBe(false);
    expect(library.hasVisual('star')).toBe(false);
    expect(library.hasVisual('picture/star')).toBe(false);
    expect(library.hasVisual('library/../.env')).toBe(false);
  });
});
