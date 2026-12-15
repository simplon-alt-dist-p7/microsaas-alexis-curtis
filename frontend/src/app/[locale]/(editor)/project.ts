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
