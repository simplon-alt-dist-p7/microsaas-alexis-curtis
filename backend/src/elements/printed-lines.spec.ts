import { describe, expect, it } from 'vitest';
import { Format } from '../projects/format.js';
import { Project, type ProjectValues } from '../projects/project.js';
import type { ListeningSide } from '../tracks/listening-side.js';
import { Track } from '../tracks/track.js';
import { Image, LinkedBlock, Text, type DisplayedData } from './element.js';
import { formatDuration, type PrintedTexts } from './printed-lines.js';

// Les textes imprimés, tels que la J-card française les écrit.
const PRINTED: PrintedTexts = {
  sideHeading: (side) => `Face ${side}`,
  sideDuration: (trackCount, duration) => `${trackCount} titres · ${duration}`,
};

// La face A de la maquette (20:44) et un titre sur la face B.
const TRACKS: [string, number, ListeningSide][] = [
  ['Ceremony', 263, 'A'],
  ['A Forest', 355, 'A'],
  ['Bizarre Love Triangle', 260, 'A'],
  ['Tainted Love', 154, 'A'],
  ['Just Like Heaven', 212, 'A'],
  ['Blue Monday', 449, 'B'],
];

// Le projet « Nuit blanche » ; chaque test ne précise que ce qui compte pour lui.
function nuitBlanche(changes: Partial<ProjectValues> = {}): Project {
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
    panelCount: 3,
    numberedTracklist: true,
    showDurations: true,
    tracks: TRACKS.map(
      ([title, durationSeconds, listeningSide], index) =>
        new Track({
          id: index + 1,
          position: index + 1,
          title,
          artist: 'Artiste',
          durationSeconds,
          listeningSide,
        }),
    ),
    stickers: [],
    elements: [],
    exportCount: 0,
    ...changes,
  });
}

const PLACEMENT = {
  number: 1,
  surface: 'jcard_front' as const,
  posXMm: 5.9,
  posYMm: 30,
  widthMm: 89.6,
  heightMm: 9,
  rotationDegrees: 0,
  stackRank: 1,
};

// Le début et la fin de chaque ligne qu'imprime un bloc lié de cette donnée.
function linesOf(displayedData: DisplayedData, project: Project): string[] {
  return new LinkedBlock(PLACEMENT, displayedData)
    .printedLines(project, PRINTED)
    .map((line) =>
      line.end === null ? line.start : `${line.start} | ${line.end}`,
    );
}

describe('Les lignes qu’imprime un élément', () => {
  it('écrit le titre imprimé, une ligne par retour à la ligne', () => {
    expect(
      linesOf('title', nuitBlanche({ jcardTitle: 'Nuit\nblanche' })),
    ).toEqual(['Nuit', 'blanche']);
  });

  it('écrit les mentions, et rien quand il n’y en a pas', () => {
    expect(
      linesOf('notes', nuitBlanche({ jcardNotes: 'C60 · Type I' })),
    ).toEqual(['C60 · Type I']);
    expect(linesOf('notes', nuitBlanche())).toEqual([]);
  });

  it('liste les titres d’une face sous son nom, numérotés à partir de 01, avec leur durée', () => {
    expect(linesOf('tracklist_b', nuitBlanche())).toEqual([
      'Face B',
      '01  Blue Monday | 7:29',
    ]);
  });

  it('n’imprime rien pour une face sans titre, pas même son nom', () => {
    const project = nuitBlanche();
    project.removeTrack(6);

    expect(linesOf('tracklist_b', project)).toEqual([]);
  });

  it('retire les numéros et les durées quand le projet les retire', () => {
    const project = nuitBlanche({
      numberedTracklist: false,
      showDurations: false,
    });

    expect(linesOf('tracklist_b', project)).toEqual(['Face B', 'Blue Monday']);
  });

  it('écrit le nombre de titres et la durée d’une face', () => {
    expect(linesOf('duration_a', nuitBlanche())).toEqual(['5 titres · 20:44']);
  });

  it('écrit un texte libre ligne à ligne, et rien pour une image', () => {
    const text = new Text(PLACEMENT, 'Pour Théo\nété 2026');
    const image = new Image(PLACEMENT, 'library/star', false);

    expect(text.printedLines().map((line) => line.start)).toEqual([
      'Pour Théo',
      'été 2026',
    ]);
    expect(image.printedLines()).toEqual([]);
  });
});

describe('Une durée imprimée', () => {
  it('s’écrit en minutes et secondes, les minutes continuant au-delà d’une heure', () => {
    expect(formatDuration(263)).toBe('4:23');
    expect(formatDuration(60)).toBe('1:00');
    expect(formatDuration(5400)).toBe('90:00');
  });
});
