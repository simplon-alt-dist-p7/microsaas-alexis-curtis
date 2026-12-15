import type { Response } from 'express';
import { ListeningSide } from '../tracks/listening-side.js';
import { projectETag } from './project-version.js';
import { Project } from './project.js';

// Ce que l'API renvoie d'un projet : ce que l'écran affiche, sans son propriétaire.
export type ProjectResponse = {
  id: number;
  title: string;
  format: { code: string; sideCapacitySeconds: number };
  tracks: {
    // l'identifiant en base, stable d'une modification à l'autre : la clé du morceau pour le front.
    // Toujours renseigné ici, la liste venant d'être lue en base.
    id: number | null;
    position: number;
    title: string;
    artist: string;
    durationSeconds: number;
    listeningSide: ListeningSide;
  }[];
};

export function toProjectResponse(project: Project): ProjectResponse {
  return {
    id: project.id,
    title: project.title,
    format: {
      code: project.format.code,
      sideCapacitySeconds: project.format.sideCapacitySeconds,
    },
    tracks: project.tracks.map((track) => ({
      id: track.id,
      position: track.position,
      title: track.title,
      artist: track.artist,
      durationSeconds: track.durationSeconds,
      listeningSide: track.listeningSide,
    })),
  };
}

// La réponse d'un projet, avec sa version dans l'en-tête ETag : le front la renverra
// dans l'en-tête If-Match de sa prochaine écriture.
export function respondWithProject(
  response: Response,
  project: Project,
): ProjectResponse {
  response.setHeader('ETag', projectETag(project));
  return toProjectResponse(project);
}
