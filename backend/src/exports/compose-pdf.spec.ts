import { describe, expect, it } from 'vitest';
import { LibraryService } from '../library/library.service.js';
import { Format } from '../projects/format.js';
import { newProjectElements } from '../projects/new-project.js';
import { Project } from '../projects/project.js';
import type { TypeSet } from '../projects/type-set.js';
import { Sticker } from '../stickers/sticker.js';
import { Track } from '../tracks/track.js';
import { composePdf, type ExportOptions } from './compose-pdf.js';

// Un nouveau projet « Nuit blanche » dans ce jeu typographique : ses seize éléments de départ,
// cinq titres sur la face A et un sur la face B.
function nuitBlanche(typeSet: TypeSet = 'dark'): Project {
  const tracks = [263, 355, 260, 154, 212, 449].map(
    (durationSeconds, index) =>
      new Track({
        id: index + 1,
        position: index + 1,
        title: `Titre ${index + 1}`,
        artist: 'Artiste',
        durationSeconds,
        listeningSide: index < 5 ? 'A' : 'B',
      }),
  );
  return new Project({
    id: 1,
    ownerId: 7,
    title: 'Nuit blanche',
    creationDate: new Date('2026-12-01T09:00:00Z'),
    modificationDate: new Date('2026-12-15T09:00:00Z'),
    format: new Format('C60', 1800),
    jcardTitle: 'Nuit blanche',
    jcardNotes: 'C60 · Type I',
    primaryColor: '#1A1C1B',
    secondaryColor: '#F1F1EE',
    accentColor: '#FFED00',
    typeSet,
    insertType: 'jcard',
    flapType: 'standard',
    panelCount: 3,
    numberedTracklist: true,
    showDurations: true,
    tracks,
    stickers: [
      new Sticker({
        side: 'A',
        backgroundColor: '#1A1C1B',
        windowShape: 'round',
      }),
      new Sticker({
        side: 'B',
        backgroundColor: '#FFED00',
        windowShape: 'square',
      }),
    ],
    elements: newProjectElements(),
    exportCount: 0,
  });
}

// Les quatre pièces, un exemplaire chacune, sur papier cartonné et vinyle, en deux couches.
const ALL_PIECES: ExportOptions = {
  pieces: [
    { piece: 'jcard_front', copies: 1 },
    { piece: 'jcard_back', copies: 1 },
    { piece: 'label_a', copies: 1 },
    { piece: 'label_b', copies: 1 },
  ],
  jcardSupport: 'cardstock',
  stickerSupport: 'vinyl',
  shareSheets: false,
  verso: 'layers',
  cutMarks: true,
  foldMarks: true,
  controlMark: true,
  language: 'fr',
};

const IMAGES = { library: new LibraryService().items(), visuals: new Map() };

// Les pages du PDF : leurs dictionnaires ne sont pas compressés.
function pageCount(pdf: Buffer): number {
  return pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length ?? 0;
}

describe('Le PDF d’un projet', () => {
  it('imprime chaque feuille de la mise en page sur une page A4', async () => {
    const pdf = await composePdf(nuitBlanche(), ALL_PIECES, IMAGES);

    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    // une feuille de carton pour la J-card, recto et verso, une de vinyle pour les étiquettes
    expect(pageCount(pdf)).toBe(2);
    // A4 : 210 × 297 mm, soit 595,28 × 841,89 points
    expect(pdf.toString('latin1')).toContain('/MediaBox [0 0 595.28 841.89]');
  });

  it('imprime le dos d’une feuille retournée sur la page qui suit sa face', async () => {
    const pdf = await composePdf(
      nuitBlanche(),
      { ...ALL_PIECES, verso: 'flip' },
      IMAGES,
    );

    expect(pageCount(pdf)).toBe(3);
  });

  it('n’imprime que les pièces choisies', async () => {
    const pdf = await composePdf(
      nuitBlanche(),
      { ...ALL_PIECES, pieces: [{ piece: 'label_b', copies: 1 }] },
      IMAGES,
    );

    expect(pageCount(pdf)).toBe(1);
  });

  it('incorpore les deux polices du jeu typographique du projet', async () => {
    const dark = (
      await composePdf(nuitBlanche('dark'), ALL_PIECES, IMAGES)
    ).toString('latin1');
    const vermilion = (
      await composePdf(nuitBlanche('vermilion'), ALL_PIECES, IMAGES)
    ).toString('latin1');

    expect(dark).toMatch(/\/FontName \/[A-Z]{6}\+Inter/);
    expect(dark).toMatch(/\/FontName \/[A-Z]{6}\+JetBrainsMono/);
    expect(vermilion).toMatch(/\/FontName \/[A-Z]{6}\+Anton/);
    expect(vermilion).toMatch(/\/FontName \/[A-Z]{6}\+CourierPrime/);
  });
});
