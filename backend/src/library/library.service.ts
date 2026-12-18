import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';

// La bibliothèque commune (SPECS § 2.2) : des formes, des motifs et des badges dessinés pour
// Curtis, rangés en SVG dans backend/library. Chacun est un seul tracé, en millimètres et d'une
// seule couleur, que l'aperçu comme le PDF peignent dans une couleur de la palette du projet.
export const LIBRARY_ENTRIES = [
  { name: 'bar', kind: 'shape' },
  { name: 'circle', kind: 'shape' },
  { name: 'star', kind: 'shape' },
  { name: 'stripes', kind: 'motif' },
  { name: 'halftone', kind: 'motif' },
  { name: 'grain', kind: 'motif' },
  { name: 'mixtape', kind: 'badge' },
  { name: 'side-a', kind: 'badge' },
  { name: 'side-b', kind: 'badge' },
] as const;

export type LibraryKind = (typeof LIBRARY_ENTRIES)[number]['kind'];

// Une image de la bibliothèque désigne son visuel ainsi : « library/star ».
const VISUAL_PREFIX = 'library/';

export type LibraryItem = {
  name: string;
  kind: LibraryKind;
  // une forme et un badge prennent l'accent de la palette, un motif la couleur du texte
  color: 'accent' | 'secondary';
  widthMm: number;
  heightMm: number;
  path: string;
};

// Le dossier des dessins, à côté de src et de dist : ce module est à la même profondeur dans les
// deux.
const LIBRARY_DIRECTORY = new URL('../../library/', import.meta.url);

// Un dessin de la bibliothèque : sa taille vient de son viewBox, en millimètres, et son tracé de
// son unique chemin. Un fichier mal formé arrête le démarrage plutôt qu'un affichage.
function readItem(entry: (typeof LIBRARY_ENTRIES)[number]): LibraryItem {
  const svg = readFileSync(new URL(`${entry.name}.svg`, LIBRARY_DIRECTORY), {
    encoding: 'utf8',
  });
  const viewBox = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  const path = / d="([^"]+)"/.exec(svg);
  if (viewBox === null || path === null) {
    throw new Error(`Dessin de la bibliothèque mal formé : ${entry.name}`);
  }
  return {
    name: entry.name,
    kind: entry.kind,
    color: entry.kind === 'motif' ? 'secondary' : 'accent',
    widthMm: Number(viewBox[1]),
    heightMm: Number(viewBox[2]),
    path: path[1],
  };
}

@Injectable()
export class LibraryService {
  // lus une fois, au démarrage : les dessins ne changent qu'avec une nouvelle version de Curtis
  private readonly libraryItems = LIBRARY_ENTRIES.map(readItem);

  items(): readonly LibraryItem[] {
    return this.libraryItems;
  }

  // Un visuel de la bibliothèque, désigné par son nom : seuls ses dessins sont reconnus.
  hasVisual(visualFile: string): boolean {
    if (!visualFile.startsWith(VISUAL_PREFIX)) {
      return false;
    }
    const name = visualFile.slice(VISUAL_PREFIX.length);
    return this.libraryItems.some((item) => item.name === name);
  }
}
