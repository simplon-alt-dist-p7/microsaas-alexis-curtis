import type { Project } from '../projects/project.js';
import type { ListeningSide } from '../tracks/listening-side.js';
import type { DisplayedData } from './element.js';

// Une ligne qu'un élément imprime : son début, et une fin calée à droite (la durée d'un titre),
// ou rien. Les mêmes que celles de l'aperçu (frontend/…/jcard-lines.ts).
export type TextLine = { key: string; start: string; end: string | null };

// Les textes imprimés dans la langue de l'export : le nom d'une face, et le nombre de ses titres
// avec sa durée.
export type PrintedTexts = {
  sideHeading: (side: ListeningSide) => string;
  sideDuration: (trackCount: number, duration: string) => string;
};

const SECONDS_PER_MINUTE = 60;

// Une durée en minutes et secondes (« 45:52 ») ; les minutes continuent au-delà d'une heure, comme
// on compte une cassette : une C90 dure 90:00.
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// Les lignes d'un texte : une par retour à la ligne. Une ligne n'y a pas d'autre identité que
// son rang.
export function linesOfText(text: string): TextLine[] {
  return text
    .split('\n')
    .map((line, index) => ({ key: `line-${index}`, start: line, end: null }));
}

// Le nom de la face, puis un titre par ligne : son numéro sur deux chiffres et sa durée calée à
// droite, si le projet les affiche. Une face sans titre n'imprime rien, pas même son nom : seul,
// il remplirait tout le cadre.
function tracklistLines(
  project: Project,
  side: ListeningSide,
  printed: PrintedTexts,
): TextLine[] {
  const tracks = project.tracks.filter((track) => track.listeningSide === side);
  if (tracks.length === 0) {
    return [];
  }
  const lines: TextLine[] = [
    { key: 'heading', start: printed.sideHeading(side), end: null },
  ];
  for (const [index, track] of tracks.entries()) {
    const number = String(index + 1).padStart(2, '0');
    lines.push({
      key: `track-${track.position}`,
      start: project.numberedTracklist
        ? `${number}  ${track.title}`
        : track.title,
      end: project.showDurations ? formatDuration(track.durationSeconds) : null,
    });
  }
  return lines;
}

// Le nombre de titres d'une face et sa durée, sur une ligne.
function durationLines(
  project: Project,
  side: ListeningSide,
  printed: PrintedTexts,
): TextLine[] {
  let trackCount = 0;
  let totalSeconds = 0;
  for (const track of project.tracks) {
    if (track.listeningSide === side) {
      trackCount += 1;
      totalSeconds += track.durationSeconds;
    }
  }
  const text = printed.sideDuration(trackCount, formatDuration(totalSeconds));
  return [{ key: 'duration', start: text, end: null }];
}

// Les lignes d'une donnée du projet, celle qu'affiche un bloc lié, sans ressaisie.
export function linesOfData(
  displayedData: DisplayedData,
  project: Project,
  printed: PrintedTexts,
): TextLine[] {
  switch (displayedData) {
    case 'title':
      return linesOfText(project.jcardTitle);
    case 'notes':
      return project.jcardNotes === null ? [] : linesOfText(project.jcardNotes);
    case 'tracklist_a':
      return tracklistLines(project, 'A', printed);
    case 'tracklist_b':
      return tracklistLines(project, 'B', printed);
    case 'duration_a':
      return durationLines(project, 'A', printed);
    case 'duration_b':
      return durationLines(project, 'B', printed);
  }
}
