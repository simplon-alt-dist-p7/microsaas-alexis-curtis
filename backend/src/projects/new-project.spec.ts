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
// L'étiquette d'un nouveau projet, à fenêtre arrondie (SPECS § 2.1) : 88,9 × 40,92 mm, et une
// fenêtre de 15,3 à 31,4 mm de haut.
const STICKER_MM = {
  width: 88.9,
  height: 40.92,
  windowTop: 15.3,
  windowBottom: 31.4,
};
// Le contenu se tient à 3 mm des bords, des plis et de la fenêtre (SPECS § 2.1).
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

  it('pose sur chaque étiquette le badge de sa face, le titre, les mentions et la durée de la face', () => {
    const badges = newProjectElements()
      .filter((element) => element instanceof Image)
      .map((element) => `${element.surface} ${element.visualFile}`);

    expect(displayedDataOn('label_a')).toEqual([
      'title',
      'notes',
      'duration_a',
    ]);
    expect(displayedDataOn('label_b')).toEqual([
      'title',
      'notes',
      'duration_b',
    ]);
    expect(badges).toEqual([
      'jcard_front library/grain',
      'jcard_front library/bar',
      'label_a library/side-a',
      'label_b library/side-b',
    ]);
  });

  it("numérote les éléments et leurs rangs d'empilement de 1 à 16, sans trou", () => {
    const elements = newProjectElements();
    const oneToSixteen = Array.from({ length: 16 }, (_, index) => index + 1);

    expect(elements.map((element) => element.number)).toEqual(oneToSixteen);
    expect(elements.map((element) => element.stackRank)).toEqual(oneToSixteen);
  });

  it('tient chaque bloc de la J-card sur un seul volet, à 3 mm des bords et des plis', () => {
    for (const element of newProjectElements()) {
      // une image peut aller jusqu'aux bords (SPECS § 2.2)
      if (element instanceof Image || !element.isOnJcard()) {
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

  it('tient chaque bloc des étiquettes au-dessus ou au-dessous de la fenêtre, à 3 mm des bords', () => {
    for (const element of newProjectElements()) {
      if (element instanceof Image || element.isOnJcard()) {
        continue;
      }
      const top = element.posYMm;
      const bottom = element.posYMm + element.heightMm;
      const aboveWindow = bottom <= STICKER_MM.windowTop - SAFETY_MARGIN_MM;
      const belowWindow = top >= STICKER_MM.windowBottom + SAFETY_MARGIN_MM;

      expect(element.posXMm).toBeGreaterThanOrEqual(SAFETY_MARGIN_MM);
      expect(element.posXMm + element.widthMm).toBeLessThanOrEqual(
        STICKER_MM.width - SAFETY_MARGIN_MM,
      );
      expect(top).toBeGreaterThanOrEqual(SAFETY_MARGIN_MM);
      expect(bottom).toBeLessThanOrEqual(STICKER_MM.height - SAFETY_MARGIN_MM);
      expect(aboveWindow || belowWindow).toBe(true);
      expect(element.rotationDegrees).toBe(0);
    }
  });
});
