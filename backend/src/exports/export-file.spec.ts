import { describe, expect, it } from 'vitest';
import { Format } from '../projects/format.js';
import { Project } from '../projects/project.js';
import { exportFileOf, pdfFileName } from './export-file.js';

// Un projet de ce titre et de ce format ; le reste ne compte pas ici.
function projectTitled(title: string, formatCode = 'C60'): Project {
  return new Project({
    id: 1,
    ownerId: 7,
    title,
    creationDate: new Date('2026-12-01T09:00:00Z'),
    modificationDate: new Date('2026-12-15T09:00:00Z'),
    format: new Format(formatCode, 1800),
    jcardTitle: title,
    jcardNotes: null,
    primaryColor: '#1A1C1B',
    secondaryColor: '#F1F1EE',
    accentColor: '#FFED00',
    typeSet: 'dark',
    insertType: 'jcard',
    flapType: 'standard',
    panelCount: 3,
    numberedTracklist: true,
    showDurations: true,
    tracks: [],
    stickers: [],
    elements: [],
    exportCount: 0,
  });
}

describe('Le fichier d’un export', () => {
  it('se range dans le bucket des exports, dans le dossier de son propriétaire', () => {
    expect(exportFileOf(7, 'abc')).toBe('exports/7/abc.pdf');
  });

  it('se télécharge sous le titre du projet et son format, comme la maquette D08', () => {
    expect(pdfFileName(projectTitled('Nuit blanche'))).toBe(
      'nuit-blanche_c60.pdf',
    );
  });

  it('retire les accents et la ponctuation du titre', () => {
    expect(pdfFileName(projectTitled('Été 2026 : pour Théo !', 'C90'))).toBe(
      'ete-2026-pour-theo_c90.pdf',
    );
  });

  it('garde le nom de Curtis pour un titre sans lettre ni chiffre', () => {
    expect(pdfFileName(projectTitled('★ ★ ★'))).toBe('curtis_c60.pdf');
  });
});
