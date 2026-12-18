import { describe, expect, it } from 'vitest';
import { STARTING_BLOCKS, TEMPLATES } from './templates.js';

describe('Les modèles de départ', () => {
  it('donnent à chaque modèle le jeu typographique de son nom, et sa palette', () => {
    expect(TEMPLATES.dark).toMatchObject({
      typeSet: 'dark',
      palette: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
    });
    expect(TEMPLATES.white).toMatchObject({
      typeSet: 'white',
      palette: { primary: '#F9F9F6', secondary: '#1A1C1B', accent: '#B81211' },
    });
    expect(TEMPLATES.vermilion).toMatchObject({
      typeSet: 'vermilion',
      palette: { primary: '#B81211', secondary: '#F9F9F6', accent: '#FFED00' },
    });
  });

  it('posent tous les mêmes blocs de départ', () => {
    expect(TEMPLATES.dark.blocks).toBe(STARTING_BLOCKS);
    expect(TEMPLATES.white.blocks).toBe(STARTING_BLOCKS);
    expect(TEMPLATES.vermilion.blocks).toBe(STARTING_BLOCKS);
  });
});
