import * as z from 'zod';
import { getWithVersion, sendWithVersion, type Versioned } from '@/lib/api';

export const LISTENING_SIDES = ['A', 'B'] as const;

export type ListeningSide = (typeof LISTENING_SIDES)[number];

// Les données du projet qu'un bloc lié affiche sur la J-card.
export const DISPLAYED_DATA = [
  'title',
  'notes',
  'tracklist_a',
  'tracklist_b',
  'duration_a',
  'duration_b',
] as const;

export type DisplayedData = (typeof DISPLAYED_DATA)[number];

// La forme de la J-card : son insert, son rabat et son nombre de volets.
export const INSERT_TYPES = ['jcard', 'ucard'] as const;

export type InsertType = (typeof INSERT_TYPES)[number];

export const FLAP_TYPES = ['standard', 'short'] as const;

export type FlapType = (typeof FLAP_TYPES)[number];

export const PANEL_COUNTS = [3, 4, 5] as const;

export type PanelCount = (typeof PANEL_COUNTS)[number];

// Une couleur de la palette, en #RRGGBB.
const colorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

// Un élément posé sur la J-card ou sur une étiquette : son cadre en millimètres depuis le coin
// haut gauche de son emplacement, sa rotation et son rang d'empilement. Le bloc lié est, pour
// l'instant, la seule nature que l'API pose.
const elementSchema = z.object({
  number: z.number().int().positive(),
  type: z.literal('linked_block'),
  displayedData: z.enum(DISPLAYED_DATA),
  surface: z.enum(['jcard_front', 'jcard_back', 'label_a', 'label_b']),
  posXMm: z.number(),
  posYMm: z.number(),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  rotationDegrees: z.number(),
  stackRank: z.number().int().positive(),
});

// Un projet tel que l'API le rend (GET /projects/:id), vérifié avant usage : la réponse vient
// d'un autre service. Le jeu typographique Sombre est le seul que l'écran sait dessiner pour
// l'instant, comme le seul modèle que l'API pose.
const projectSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  format: z.object({
    code: z.string(),
    sideCapacitySeconds: z.number().int().positive(),
  }),
  jcardTitle: z.string(),
  jcardNotes: z.string().nullable(),
  typeSet: z.literal('dark'),
  colors: z.object({
    primary: colorSchema,
    secondary: colorSchema,
    accent: colorSchema,
  }),
  insertType: z.enum(INSERT_TYPES),
  flapType: z.enum(FLAP_TYPES),
  panelCount: z.literal(PANEL_COUNTS),
  numberedTracklist: z.boolean(),
  showDurations: z.boolean(),
  elements: z.array(elementSchema),
  tracks: z.array(
    z.object({
      id: z.number().int(),
      position: z.number().int().positive(),
      title: z.string(),
      artist: z.string(),
      durationSeconds: z.number().int().positive(),
      listeningSide: z.enum(LISTENING_SIDES),
    }),
  ),
});

export type Project = z.infer<typeof projectSchema>;

export type ProjectTrack = Project['tracks'][number];

export type ProjectElement = Project['elements'][number];

// Le projet et sa version : chaque écriture renverra la version qu'elle modifie.
export type VersionedProject = { project: Project; version: string };

// La clé du projet dans le cache de TanStack Query, la même pour le lire et pour écrire.
export function projectQueryKey(projectId: number) {
  return ['project', projectId] as const;
}

// La réponse de l'API, vérifiée : le projet et sa version.
function toVersionedProject({ body, version }: Versioned): VersionedProject {
  return { project: projectSchema.parse(body), version };
}

export async function fetchProject(
  projectId: number,
): Promise<VersionedProject> {
  return toVersionedProject(await getWithVersion(`/projects/${projectId}`));
}

export type NewTrack = {
  title: string;
  artist: string;
  durationSeconds: number;
};

// Ajoute un titre en fin de liste ; l'API le range sur une face selon la règle de
// répartition, et rend le projet à jour avec sa nouvelle version.
export async function addTrack(
  projectId: number,
  version: string,
  track: NewTrack,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion(
      'POST',
      `/projects/${projectId}/tracks`,
      version,
      track,
    ),
  );
}

// La position d'un titre dans le projet tel qu'il est au moment d'écrire. L'API désigne
// un titre par sa position, qu'une écriture précédente (suppression, déplacement) a pu
// changer : le front, lui, le suit par son identifiant.
export function positionOf(project: Project, trackId: number): number {
  const track = project.tracks.find((each) => each.id === trackId);
  if (track === undefined) {
    throw new Error('Ce titre n’est plus dans la liste');
  }
  return track.position;
}

// Les champs modifiés d'un titre, et eux seuls : un champ absent garde sa valeur. La
// position déplace le titre dans la liste ; la face d'écoute le passe sur l'autre face.
export type TrackChanges = Partial<
  NewTrack & { position: number; listeningSide: ListeningSide }
>;

// Un titre se désigne par sa position dans la liste, comme dans l'API.
export async function updateTrack(
  projectId: number,
  version: string,
  position: number,
  changes: TrackChanges,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion(
      'PATCH',
      `/projects/${projectId}/tracks/${position}`,
      version,
      changes,
    ),
  );
}

// L'API renumérote la liste, sans trou.
export async function removeTrack(
  projectId: number,
  version: string,
  position: number,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion(
      'DELETE',
      `/projects/${projectId}/tracks/${position}`,
      version,
    ),
  );
}

// Les réglages de la J-card modifiés à l'étape 2, et eux seuls : un réglage absent garde sa
// valeur. Des mentions vidées ('') n'en sont plus : l'API les enregistre comme absentes.
export type ProjectChanges = Partial<
  Pick<
    Project,
    | 'jcardTitle'
    | 'insertType'
    | 'flapType'
    | 'panelCount'
    | 'numberedTracklist'
    | 'showDurations'
  > & {
    jcardNotes: string;
  }
>;

export async function updateProject(
  projectId: number,
  version: string,
  changes: ProjectChanges,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion('PATCH', `/projects/${projectId}`, version, changes),
  );
}

// Les changements d'un élément, et eux seuls : son cadre en millimètres, sa rotation en degrés
// et son rang d'empilement, 1 tout au fond.
export type ElementChanges = Partial<{
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
  rotationDegrees: number;
  stackRank: number;
}>;

// Un élément se désigne par son numéro, stable d'une modification à l'autre.
export async function updateElement(
  projectId: number,
  version: string,
  elementNumber: number,
  changes: ElementChanges,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion(
      'PATCH',
      `/projects/${projectId}/elements/${elementNumber}`,
      version,
      changes,
    ),
  );
}

// L'API renumérote la pile, sans trou.
export async function removeElement(
  projectId: number,
  version: string,
  elementNumber: number,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion(
      'DELETE',
      `/projects/${projectId}/elements/${elementNumber}`,
      version,
    ),
  );
}

// Le rang d'empilement d'un élément dans le projet tel qu'il est au moment d'écrire : une
// écriture précédente (déplacement, suppression) a pu renuméroter la pile.
export function stackRankOf(project: Project, elementNumber: number): number {
  const element = project.elements.find(
    (each) => each.number === elementNumber,
  );
  if (element === undefined) {
    throw new Error('Cet élément n’est plus dans la J-card');
  }
  return element.stackRank;
}
