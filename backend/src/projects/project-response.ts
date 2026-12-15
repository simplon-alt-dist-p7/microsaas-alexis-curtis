import { ListeningSide } from '../tracks/listening-side.js';
import { Project } from './project.js';

// Ce que l'API renvoie d'un projet : ce que l'écran affiche, sans son propriétaire.
export type ProjectResponse = {
  id: number;
  title: string;
  format: { code: string; sideCapacitySeconds: number };
  tracks: {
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
      position: track.position,
      title: track.title,
      artist: track.artist,
      durationSeconds: track.durationSeconds,
      listeningSide: track.listeningSide,
    })),
  };
}
