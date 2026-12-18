import { formatDuration } from '@/lib/duration';
import type {
  DisplayedData,
  ListeningSide,
  Project,
  ProjectElement,
} from '../../project';
import type { TextLine } from './jcard-layout';

// Les textes que la J-card imprime dans la langue de l'utilisateur : le nom d'une face, et le
// nombre de ses titres avec sa durée.
export type PrintedTexts = {
  sideHeading: (side: ListeningSide) => string;
  sideDuration: (trackCount: number, duration: string) => string;
};

// Les lignes d'un texte saisi : une par retour à la ligne. Une ligne n'y a pas d'autre
// identité que son rang.
function linesOfText(text: string): TextLine[] {
  return text
    .split('\n')
    .map((line, index) => ({ key: `line-${index}`, start: line, end: null }));
}

function tracksOfSide(project: Project, side: ListeningSide) {
  return project.tracks.filter((track) => track.listeningSide === side);
}

// Le nom de la face, puis un titre par ligne : son numéro sur deux chiffres, comme à l'étape 1,
// et sa durée calée à droite, si le projet les affiche.
function tracklistLines(
  project: Project,
  side: ListeningSide,
  printed: PrintedTexts,
): TextLine[] {
  const tracks = tracksOfSide(project, side);
  // une face sans titre n'imprime rien, pas même son nom : seul, il remplirait tout le cadre
  if (tracks.length === 0) {
    return [];
  }
  const lines: TextLine[] = [
    { key: 'heading', start: printed.sideHeading(side), end: null },
  ];
  for (const [index, track] of tracks.entries()) {
    const number = String(index + 1).padStart(2, '0');
    lines.push({
      key: `track-${track.id}`,
      start: project.numberedTracklist
        ? `${number}  ${track.title}`
        : track.title,
      end: project.showDurations ? formatDuration(track.durationSeconds) : null,
    });
  }
  return lines;
}

function durationLines(
  project: Project,
  side: ListeningSide,
  printed: PrintedTexts,
): TextLine[] {
  const tracks = tracksOfSide(project, side);
  let totalSeconds = 0;
  for (const track of tracks) {
    totalSeconds += track.durationSeconds;
  }
  const text = printed.sideDuration(
    tracks.length,
    formatDuration(totalSeconds),
  );
  return [{ key: 'duration', start: text, end: null }];
}

// Les lignes qu'affiche un bloc lié : la donnée du projet qu'il suit, sans ressaisie.
export function linesOf(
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

// Les lignes qu'imprime un élément : celles de son texte libre, ou celles de la donnée qu'il suit.
export function linesOfElement(
  element: ProjectElement,
  project: Project,
  printed: PrintedTexts,
): TextLine[] {
  if (element.type === 'text') {
    return linesOfText(element.content);
  }
  // une image n'écrit rien
  if (element.type === 'image') {
    return [];
  }
  return linesOf(element.displayedData, project, printed);
}
