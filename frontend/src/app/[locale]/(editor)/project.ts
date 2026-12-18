import * as z from 'zod';
import { getWithVersion, sendWithVersion, type Versioned } from '@/lib/api';

export const LISTENING_SIDES = ['A', 'B'] as const;

export type ListeningSide = (typeof LISTENING_SIDES)[number];

// Un projet tel que l'API le rend (GET /projects/:id), vérifié avant usage : la réponse vient
// d'un autre service.
const projectSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  format: z.object({
    code: z.string(),
    sideCapacitySeconds: z.number().int().positive(),
  }),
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
