// Les cinq étapes de l'éditeur, dans l'ordre, chacune à son adresse.
export const EDITOR_STEPS = [
  { key: 'tracklist', path: '/projects/tracklist' },
  { key: 'jcard', path: '/projects/jcard' },
  { key: 'sideA', path: '/projects/side-a' },
  { key: 'sideB', path: '/projects/side-b' },
  { key: 'export', path: '/projects/export' },
] as const;

export type EditorStepKey = (typeof EDITOR_STEPS)[number]['key'];

// L'adresse d'une étape pour ce projet : le projet est dans l'adresse (?id=…).
export function stepHref(path: string, projectId: number): string {
  return `${path}?id=${projectId}`;
}
