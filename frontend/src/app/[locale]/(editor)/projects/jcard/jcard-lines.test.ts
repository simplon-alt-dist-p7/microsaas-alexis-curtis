import { describe, expect, it } from 'vitest';
import { NUIT_BLANCHE } from '../../fixtures';
import { linesOf, type PrintedTexts } from './jcard-lines';

// Les textes imprimés, tels que la J-card française les écrit.
const PRINTED: PrintedTexts = {
  sideHeading: (side) => `Face ${side}`,
  sideDuration: (trackCount, duration) => `${trackCount} titres · ${duration}`,
};

// Le début et la fin de chaque ligne, lisibles d'un coup d'œil.
function texts(lines: ReturnType<typeof linesOf>): string[] {
  return lines.map((line) =>
    line.end === null ? line.start : `${line.start} | ${line.end}`,
  );
}

describe('Les lignes d’un bloc lié', () => {
  it('écrit le titre imprimé, une ligne par retour à la ligne', () => {
    const project = { ...NUIT_BLANCHE, jcardTitle: 'Nuit\nblanche' };

    expect(texts(linesOf('title', project, PRINTED))).toEqual([
      'Nuit',
      'blanche',
    ]);
  });

  it('écrit les mentions, et rien quand il n’y en a pas', () => {
    const withNotes = { ...NUIT_BLANCHE, jcardNotes: 'C60 · Type I' };

    expect(texts(linesOf('notes', withNotes, PRINTED))).toEqual([
      'C60 · Type I',
    ]);
    expect(linesOf('notes', NUIT_BLANCHE, PRINTED)).toEqual([]);
  });

  it('liste les titres d’une face sous son nom, numérotés à partir de 01, avec leur durée', () => {
    expect(texts(linesOf('tracklist_b', NUIT_BLANCHE, PRINTED))).toEqual([
      'Face B',
      '01  Blue Monday | 7:29',
    ]);
  });

  it('n’imprime rien pour une face sans titre, pas même son nom', () => {
    const project = {
      ...NUIT_BLANCHE,
      tracks: NUIT_BLANCHE.tracks.filter(
        (track) => track.listeningSide === 'A',
      ),
    };

    expect(linesOf('tracklist_b', project, PRINTED)).toEqual([]);
  });

  it('retire les numéros et les durées quand le projet les retire', () => {
    const project = {
      ...NUIT_BLANCHE,
      numberedTracklist: false,
      showDurations: false,
    };

    expect(texts(linesOf('tracklist_b', project, PRINTED))).toEqual([
      'Face B',
      'Blue Monday',
    ]);
  });

  it('écrit le nombre de titres et la durée d’une face', () => {
    expect(texts(linesOf('duration_a', NUIT_BLANCHE, PRINTED))).toEqual([
      '5 titres · 20:44',
    ]);
  });
});
