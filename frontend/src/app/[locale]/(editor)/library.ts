import { useQuery } from '@tanstack/react-query';
import * as z from 'zod';
import { getFromApi } from '@/lib/api';

// Les dessins que l'écran sait nommer, dans l'ordre de la bibliothèque commune : trois formes,
// trois motifs, trois badges. Un dessin que l'API ajouterait n'apparaît qu'avec son nom.
export const LIBRARY_NAMES = [
  'bar',
  'circle',
  'star',
  'stripes',
  'halftone',
  'grain',
  'mixtape',
  'side-a',
  'side-b',
] as const;

export type LibraryName = (typeof LIBRARY_NAMES)[number];

export const LIBRARY_KINDS = ['shape', 'motif', 'badge'] as const;

// Un dessin de la bibliothèque (GET /library) : un seul tracé, en millimètres, que la J-card peint
// dans une couleur de sa palette. Vérifié avant usage : il vient de l'API.
const libraryItemSchema = z.object({
  name: z.string(),
  kind: z.enum(LIBRARY_KINDS),
  color: z.enum(['accent', 'secondary']),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  path: z.string(),
});

export type LibraryItem = z.infer<typeof libraryItemSchema> & {
  name: LibraryName;
};

function isNamed(item: z.infer<typeof libraryItemSchema>): item is LibraryItem {
  return LIBRARY_NAMES.some((name) => name === item.name);
}

async function fetchLibrary(): Promise<LibraryItem[]> {
  const items = z.array(libraryItemSchema).parse(await getFromApi('/library'));
  return items.filter(isNamed);
}

// La bibliothèque ne change qu'avec une nouvelle version de Curtis : elle se lit une fois par
// visite, et seulement quand l'écran en a besoin.
export function useLibrary(isNeeded: boolean) {
  return useQuery({
    queryKey: ['library'],
    queryFn: fetchLibrary,
    enabled: isNeeded,
    staleTime: Infinity,
  });
}

// Une image de la bibliothèque désigne son dessin ainsi : « library/star ».
const VISUAL_PREFIX = 'library/';

export function libraryVisual(name: LibraryName): string {
  return `${VISUAL_PREFIX}${name}`;
}

// Le nom du dessin qu'une image montre, s'il vient de la bibliothèque et que l'écran le connaît.
export function libraryNameOf(visualFile: string): LibraryName | undefined {
  if (!visualFile.startsWith(VISUAL_PREFIX)) {
    return undefined;
  }
  const name = visualFile.slice(VISUAL_PREFIX.length);
  return LIBRARY_NAMES.find((each) => each === name);
}
