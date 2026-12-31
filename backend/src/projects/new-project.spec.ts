import { describe, expect, it } from 'vitest';
import { Image, LinkedBlock } from '../elements/element.js';
import { newProjectElements } from './new-project.js';

// La J-card d'un nouveau projet, lue dépliée, la façade en haut (SPECS § 2.1) : 101,5 mm de
// large ; en hauteur, la façade (65 mm), le dos (12,5 mm) et le rabat standard (26,5 mm).
const JCARD_WIDTH_MM = 101.5;
const PANELS_MM = [
  { top: 0, bottom: 65 },
  { top: 65, bottom: 77.5 },
  { top: 77.5, bottom: 104 },
];
// Le contenu se tient à 3 mm des bords et des plis (SPECS § 2.1).
const SAFETY_MARGIN_MM = 3;

// La donnée qu'affiche chaque bloc lié posé sur cet emplacement, dans l'ordre des numéros.
function displayedDataOn(surface: string): string[] {
  const displayedData: string[] = [];
  for (const element of newProjectElements()) {
    if (element.surface === surface && element instanceof LinkedBlock) {
      displayedData.push(element.displayedData);
    }
  }
  return displayedData;
}

describe("Les éléments d'un nouveau projet (modèle Sombre)", () => {
  it('pose au recto le titre sur la façade et sur le dos, la durée de la face A, sa liste et les mentions', () => {
    expect(displayedDataOn('jcard_front')).toEqual([
      'title',
      'duration_a',
      'title',
      'tracklist_a',
      'notes',
    ]);
  });

  it('pose au verso la liste de la face B', () => {
    expect(displayedDataOn('jcard_back')).toEqual(['tracklist_b']);
  });

  it('pose au fond de la façade l’image de couverture, assombrie, puis la barre', () => {
    const [cover, bar] = newProjectElements();

    expect(cover).toBeInstanceOf(Image);
    expect(cover.values()).toMatchObject({
      visualFile: 'library/grain',
      darkened: true,
      stackRank: 1,
    });
    expect(bar.values()).toMatchObject({
      visualFile: 'library/bar',
      darkened: false,
      stackRank: 2,
    });
  });

  it("numérote les éléments et leurs rangs d'empilement de 1 à 8, sans trou", () => {
    const elements = newProjectElements();

    expect(elements.map((element) => element.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(elements.map((element) => element.stackRank)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });

  it('tient chaque bloc sur un seul volet, à 3 mm des bords et des plis', () => {
    for (const element of newProjectElements()) {
      // une image peut aller jusqu'aux bords (SPECS § 2.2)
      if (element instanceof Image) {
        continue;
      }
      const left = element.posXMm;
      const right = element.posXMm + element.widthMm;
      const top = element.posYMm;
      const bottom = element.posYMm + element.heightMm;
      const panel = PANELS_MM.find(
        (candidate) =>
          top >= candidate.top + SAFETY_MARGIN_MM &&
          bottom <= candidate.bottom - SAFETY_MARGIN_MM,
      );

      expect(left).toBeGreaterThanOrEqual(SAFETY_MARGIN_MM);
      expect(right).toBeLessThanOrEqual(JCARD_WIDTH_MM - SAFETY_MARGIN_MM);
      expect(panel).toBeDefined();
      expect(element.rotationDegrees).toBe(0);
    }
  });
});
