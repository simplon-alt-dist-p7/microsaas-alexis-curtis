import { describe, expect, it } from 'vitest';
import {
  STARTING_ELEMENTS,
  STICKER_STARTING_ELEMENTS,
  TEMPLATES,
} from './templates.js';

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

  it('posent tous les mêmes éléments de départ', () => {
    expect(TEMPLATES.dark.elements).toBe(STARTING_ELEMENTS);
    expect(TEMPLATES.white.elements).toBe(STARTING_ELEMENTS);
    expect(TEMPLATES.vermilion.elements).toBe(STARTING_ELEMENTS);
  });

  it('posent tout au fond de la façade l’image de couverture, le grain assombri, puis la barre au-dessus du titre', () => {
    const [cover, bar, title] = STARTING_ELEMENTS;

    expect(cover).toEqual({
      type: 'image',
      visualFile: 'library/grain',
      darkened: true,
      surface: 'jcard_front',
      posXMm: 0,
      posYMm: 0,
      widthMm: 101.5,
      heightMm: 65,
    });
    expect(bar).toMatchObject({
      type: 'image',
      visualFile: 'library/bar',
      darkened: false,
    });
    // la barre se tient au-dessus du titre de la façade
    expect(bar.posYMm + bar.heightMm).toBeLessThan(title.posYMm);
  });

  it('posent les mêmes éléments sur les deux étiquettes, chacune avec le badge et la durée de sa face', () => {
    const sideA = STICKER_STARTING_ELEMENTS.slice(0, 4);
    const sideB = STICKER_STARTING_ELEMENTS.slice(4);

    expect(STICKER_STARTING_ELEMENTS).toHaveLength(8);
    expect(sideA[0]).toMatchObject({
      type: 'image',
      visualFile: 'library/side-a',
      surface: 'label_a',
    });
    expect(sideB[0]).toMatchObject({
      type: 'image',
      visualFile: 'library/side-b',
      surface: 'label_b',
    });
    expect(sideA[3]).toMatchObject({ displayedData: 'duration_a' });
    expect(sideB[3]).toMatchObject({ displayedData: 'duration_b' });
    // les mêmes cadres sur les deux étiquettes
    expect(sideB.map((element) => element.posYMm)).toEqual(
      sideA.map((element) => element.posYMm),
    );
  });
});
