import { describe, expect, it } from 'vitest';
import type { Surface } from '../elements/element.js';
import { Format } from '../projects/format.js';
import type { PanelCount } from '../projects/jcard-shape.js';
import { Project } from '../projects/project.js';
import { Sticker } from '../stickers/sticker.js';
import { imposeSheets, type LayoutOptions } from './imposition.js';

// Un projet dont la J-card a ce nombre de volets, et deux étiquettes à fenêtre arrondie.
function projectWith(panelCount: PanelCount = 3): Project {
  return new Project({
    id: 1,
    ownerId: 7,
    title: 'Nuit blanche',
    creationDate: new Date('2026-12-01T09:00:00Z'),
    modificationDate: new Date('2026-12-15T09:00:00Z'),
    format: new Format('C60', 1800),
    jcardTitle: 'Nuit blanche',
    jcardNotes: null,
    primaryColor: '#1A1C1B',
    secondaryColor: '#F1F1EE',
    accentColor: '#FFED00',
    typeSet: 'dark',
    insertType: 'jcard',
    flapType: 'standard',
    panelCount,
    numberedTracklist: true,
    showDurations: true,
    tracks: [],
    stickers: ['A', 'B'].map(
      (side) =>
        new Sticker({
          side: side as 'A' | 'B',
          backgroundColor: '#1A1C1B',
          windowShape: 'round',
        }),
    ),
    elements: [],
    exportCount: 0,
  });
}

// Ces pièces, avec ces nombres d'exemplaires, sur papier cartonné et vinyle, en deux couches ;
// chaque test ne précise que ce qui compte pour lui.
function optionsFor(
  copies: Partial<Record<Surface, number>>,
  changes: Partial<LayoutOptions> = {},
): LayoutOptions {
  return {
    pieces: Object.entries(copies).map(([piece, count]) => ({
      piece: piece as Surface,
      copies: count,
    })),
    jcardSupport: 'cardstock',
    stickerSupport: 'vinyl',
    shareSheets: false,
    verso: 'layers',
    ...changes,
  };
}

describe('La mise en page sur des feuilles A4', () => {
  it('pose deux J-cards de 3 volets par feuille, l’une sous l’autre, debout', () => {
    const layout = imposeSheets(projectWith(3), optionsFor({ jcard_front: 3 }));

    expect(layout.sheets.map((sheet) => sheet.front.length)).toEqual([2, 1]);
    // 101,5 × 104 mm, plus 3 mm de fond perdu et 5 mm de repères de chaque côté : 117,5 × 120 mm
    expect(layout.sheets[0].front).toEqual([
      expect.objectContaining({ xMm: 5, yMm: 5, rotationDegrees: 0 }),
      expect.objectContaining({ xMm: 5, yMm: 125, rotationDegrees: 0 }),
    ]);
  });

  it('couche les J-cards de 4 volets pour en poser deux par feuille', () => {
    const layout = imposeSheets(projectWith(4), optionsFor({ jcard_front: 2 }));

    expect(layout.sheets).toHaveLength(1);
    expect(
      layout.sheets[0].front.map((placement) => placement.rotationDegrees),
    ).toEqual([90, 90]);
  });

  it('ne pose qu’une J-card de 5 volets par feuille : couchée, elle serait plus large qu’une A4', () => {
    const layout = imposeSheets(projectWith(5), optionsFor({ jcard_front: 2 }));

    expect(layout.sheets).toHaveLength(2);
    expect(layout.sheets[0].front[0].rotationDegrees).toBe(0);
  });

  it('pose six étiquettes par feuille, couchées, et passe à une autre feuille au septième', () => {
    const six = imposeSheets(projectWith(), optionsFor({ label_a: 6 }));
    const seven = imposeSheets(projectWith(), optionsFor({ label_a: 7 }));

    expect(six.sheets).toHaveLength(1);
    expect(six.sheets[0].front[0].rotationDegrees).toBe(90);
    expect(seven.sheets).toHaveLength(2);
  });

  it('serre la J-card et les étiquettes sur une feuille de leur papier ordinaire commun', () => {
    const layout = imposeSheets(
      projectWith(),
      optionsFor(
        { jcard_front: 1, label_a: 1, label_b: 1 },
        { jcardSupport: 'plain', stickerSupport: 'plain', shareSheets: true },
      ),
    );

    expect(layout.sheets).toHaveLength(1);
    expect(layout.sheets[0].support).toBe('plain');
    expect(layout.passCount).toBe(1);
  });

  it('répartit les pièces par support quand l’utilisateur ne les serre pas, même sur un papier commun', () => {
    const layout = imposeSheets(
      projectWith(),
      optionsFor(
        { jcard_front: 1, label_a: 1 },
        { jcardSupport: 'plain', stickerSupport: 'plain' },
      ),
    );

    expect(layout.sheets).toHaveLength(2);
    expect(layout.passCount).toBe(2);
  });

  it('ne met jamais deux supports sur une feuille : un passage par support', () => {
    const layout = imposeSheets(
      projectWith(),
      optionsFor({ jcard_front: 1, label_a: 1 }),
    );

    expect(layout.sheets.map((sheet) => sheet.support)).toEqual([
      'cardstock',
      'vinyl',
    ]);
    expect(layout.passCount).toBe(2);
  });

  it('imprime chaque verso au dos de son recto, en miroir, en retournant la feuille', () => {
    const layout = imposeSheets(
      projectWith(),
      optionsFor({ jcard_front: 1, jcard_back: 1 }, { verso: 'flip' }),
    );

    const [sheet] = layout.sheets;
    expect(layout.sheets).toHaveLength(1);
    expect(sheet.front).toEqual([
      expect.objectContaining({ piece: 'jcard_front', xMm: 5 }),
    ]);
    // la feuille retournée de gauche à droite : 210 − 5 − 117,5 = 87,5 mm
    expect(sheet.back).toEqual([
      expect.objectContaining({ piece: 'jcard_back', xMm: 87.5, yMm: 5 }),
    ]);
    expect(layout.passCount).toBe(2);
    expect(layout.misalignmentRisk).toBe(true);
  });

  it('couche un verso dans l’autre sens au dos d’un recto couché', () => {
    // deux J-cards de 4 volets : couchées, elles tiennent sur une feuille
    const layout = imposeSheets(
      projectWith(4),
      optionsFor({ jcard_front: 2, jcard_back: 2 }, { verso: 'flip' }),
    );

    expect(layout.sheets[0].front[0].rotationDegrees).toBe(90);
    expect(layout.sheets[0].back[0].rotationDegrees).toBe(270);
  });

  it('imprime seul, sur la face d’une feuille, un verso de plus que les rectos', () => {
    const layout = imposeSheets(
      projectWith(),
      optionsFor({ jcard_front: 1, jcard_back: 2 }, { verso: 'flip' }),
    );

    const fronts = layout.sheets.flatMap((sheet) => sheet.front);
    const backs = layout.sheets.flatMap((sheet) => sheet.back);
    expect(fronts.map((placement) => placement.piece)).toEqual([
      'jcard_front',
      'jcard_back',
    ]);
    expect(backs.map((placement) => placement.piece)).toEqual(['jcard_back']);
  });

  it('pose recto et verso sur la face des feuilles, sans retournement, en deux couches', () => {
    const layout = imposeSheets(
      projectWith(),
      optionsFor({ jcard_front: 1, jcard_back: 1 }),
    );

    expect(layout.sheets).toHaveLength(1);
    expect(layout.sheets[0].back).toEqual([]);
    expect(layout.passCount).toBe(1);
    expect(layout.misalignmentRisk).toBe(false);
  });
});
