import { describe, expect, it } from 'vitest';
import {
  isOwnVisual,
  storagePathOf,
  visualDetailsOf,
  visualFileOf,
} from './visual-file.js';

const ID = '2f1c9a3e-5b7d-4e2a-9c1b-0d3e5f7a9b1c';

describe('La référence d’un visuel déposé', () => {
  it('porte le dossier de son propriétaire et sa définition en pixels', () => {
    const visualFile = visualFileOf(7, ID, 2788, 1270);

    expect(visualFile).toBe(`visuals/7/${ID}-2788x1270.webp`);
    expect(visualDetailsOf(visualFile)).toEqual({
      ownerId: 7,
      widthPx: 2788,
      heightPx: 1270,
    });
    expect(storagePathOf(visualFile)).toBe(`7/${ID}-2788x1270.webp`);
  });

  it('ne reconnaît ni un dessin de la bibliothèque, ni une référence mal formée', () => {
    expect(visualDetailsOf('library/star')).toBeNull();
    expect(visualDetailsOf(`visuals/7/${ID}.webp`)).toBeNull();
    expect(visualDetailsOf(`visuals/7/../8/${ID}-10x10.webp`)).toBeNull();
    expect(visualDetailsOf(`visuals/7/${ID}-10x10.png`)).toBeNull();
  });

  it('appartient à celui qui l’a déposé, et à lui seul', () => {
    const visualFile = visualFileOf(7, ID, 600, 400);

    expect(isOwnVisual(7, visualFile)).toBe(true);
    expect(isOwnVisual(8, visualFile)).toBe(false);
    expect(isOwnVisual(7, 'library/star')).toBe(false);
  });
});
