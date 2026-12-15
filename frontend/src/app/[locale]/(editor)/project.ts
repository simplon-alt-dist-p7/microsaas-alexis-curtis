import * as z from 'zod';
import { getWithVersion, postWithVersion } from '@/lib/api';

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

export async function fetchProject(
  projectId: number,
): Promise<VersionedProject> {
  const { body, version } = await getWithVersion(`/projects/${projectId}`);
  return { project: projectSchema.parse(body), version };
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
  const response = await postWithVersion(
    `/projects/${projectId}/tracks`,
    version,
    track,
  );
  return {
    project: projectSchema.parse(response.body),
    version: response.version,
  };
}
