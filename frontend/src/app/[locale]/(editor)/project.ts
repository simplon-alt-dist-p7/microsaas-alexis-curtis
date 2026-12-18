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

// Les trois jeux typographiques de Curtis, nommés d'après leur modèle : Sombre, Blanc, Vermillon.
export const TYPE_SETS = ['dark', 'white', 'vermilion'] as const;

export type TypeSet = (typeof TYPE_SETS)[number];

// Les trois modèles de Curtis, nommés comme le jeu typographique qu'ils proposent.
export const TEMPLATE_NAMES = ['dark', 'white', 'vermilion'] as const;

export type TemplateName = (typeof TEMPLATE_NAMES)[number];

// Les deux fenêtres d'une étiquette : arrondie ou rectangulaire, chacune avec son gabarit.
export const WINDOW_SHAPES = ['round', 'square'] as const;

export type WindowShape = (typeof WINDOW_SHAPES)[number];

// Une couleur de la palette, en #RRGGBB.
const colorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

// Les emplacements d'un élément : le recto et le verso de la J-card, les deux étiquettes.
export const SURFACES = [
  'jcard_front',
  'jcard_back',
  'label_a',
  'label_b',
] as const;

export type Surface = (typeof SURFACES)[number];

// Un élément de la J-card, au recto ou au verso ; les autres sont sur les étiquettes.
export function isOnJcard(element: { surface: Surface }): boolean {
  return element.surface === 'jcard_front' || element.surface === 'jcard_back';
}

// Ce que toutes les natures d'élément ont en commun : leur cadre en millimètres depuis le coin
// haut gauche de leur emplacement, leur rotation, leur rang d'empilement, et les alertes de l'API
// (à cheval sur un pli ou sur la fenêtre d'une étiquette ; à moins de 3 mm d'un bord, d'un pli,
// d'un trou ou de la fenêtre).
const placementShape = {
  number: z.number().int().positive(),
  surface: z.enum(SURFACES),
  posXMm: z.number(),
  posYMm: z.number(),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  rotationDegrees: z.number(),
  stackRank: z.number().int().positive(),
  crossesFold: z.boolean(),
  crossesWindow: z.boolean(),
  leavesSafeArea: z.boolean(),
  // un visuel déposé qui s'imprimerait sous 300 dpi
  lowResolution: z.boolean(),
};

// Un élément : un bloc lié, qui affiche une donnée du projet, ou un texte libre.
const elementSchema = z.discriminatedUnion('type', [
  z.object({
    ...placementShape,
    type: z.literal('linked_block'),
    displayedData: z.enum(DISPLAYED_DATA),
  }),
  z.object({
    ...placementShape,
    type: z.literal('text'),
    content: z.string(),
  }),
  z.object({
    ...placementShape,
    type: z.literal('image'),
    visualFile: z.string(),
    darkened: z.boolean(),
  }),
]);

// Un projet tel que l'API le rend (GET /projects/:id), vérifié avant usage : la réponse vient
// d'un autre service.
const projectSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  format: z.object({
    code: z.string(),
    sideCapacitySeconds: z.number().int().positive(),
  }),
  jcardTitle: z.string(),
  jcardNotes: z.string().nullable(),
  typeSet: z.enum(TYPE_SETS),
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
  // les étiquettes A et B : leur couleur de fond et leur fenêtre
  stickers: z.array(
    z.object({
      side: z.enum(LISTENING_SIDES),
      backgroundColor: colorSchema,
      windowShape: z.enum(WINDOW_SHAPES),
    }),
  ),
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

// Les trois couleurs de la J-card : le fond, le texte et l'accent.
export type Palette = Project['colors'];

export type ProjectElement = Project['elements'][number];

export type ProjectSticker = Project['stickers'][number];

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
    | 'colors'
    | 'typeSet'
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

// Les réglages d'une étiquette modifiés aux étapes 3 et 4, et eux seuls : sa couleur de fond et
// sa fenêtre.
export type StickerChanges = Partial<{
  backgroundColor: string;
  windowShape: WindowShape;
}>;

// Une étiquette se désigne par sa face, comme dans l'API.
export async function updateSticker(
  projectId: number,
  version: string,
  side: ListeningSide,
  changes: StickerChanges,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion(
      'PATCH',
      `/projects/${projectId}/stickers/${side}`,
      version,
      changes,
    ),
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
  // le contenu d'un texte libre ; celui d'un bloc lié suit le projet
  content: string;
  // une image assombrie garde lisible ce qui est posé dessus
  darkened: boolean;
}>;

// Un élément à poser : sa pièce, sa nature et ce qu'il affiche, puis son cadre.
export type NewElement = (
  | { type: 'text'; content: string }
  | { type: 'linked_block'; displayedData: DisplayedData }
  | { type: 'image'; visualFile: string }
) & {
  surface: Surface;
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
  rotationDegrees: number;
};

// L'API pose l'élément au-dessus des autres, avec le numéro qui suit le plus grand.
export async function addElement(
  projectId: number,
  version: string,
  element: NewElement,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion(
      'POST',
      `/projects/${projectId}/elements`,
      version,
      element,
    ),
  );
}

// Repartir d'un modèle : l'API remplace la composition de la J-card, sa palette et son jeu.
export async function startFromTemplate(
  projectId: number,
  version: string,
  template: TemplateName,
): Promise<VersionedProject> {
  return toVersionedProject(
    await sendWithVersion('POST', `/projects/${projectId}/template`, version, {
      template,
    }),
  );
}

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
