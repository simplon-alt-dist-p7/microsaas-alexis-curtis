import type { Response } from 'express';
import { ListeningSide } from '../tracks/listening-side.js';
import { projectETag } from './project-version.js';
import { Project } from './project.js';
import type { ProjectCounts } from './projects.repository.js';
import type { ProjectList } from './projects.service.js';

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

// Ce que « Mes projets » affiche d'un projet : sa carte, sans sa liste.
export type ProjectSummaryResponse = {
  id: number;
  title: string;
  formatCode: string;
  creationDate: Date;
  trackCount: number;
  totalDurationSeconds: number;
  isReady: boolean;
  // les couleurs de la J-card, pour la pochette de la carte
  colors: { primary: string; secondary: string; accent: string };
};

export type ProjectListResponse = {
  projects: ProjectSummaryResponse[];
  counts: ProjectCounts;
  page: number;
  pageCount: number;
};

function toProjectSummary(project: Project): ProjectSummaryResponse {
  let totalDurationSeconds = 0;
  for (const track of project.tracks) {
    totalDurationSeconds += track.durationSeconds;
  }
  return {
    id: project.id,
    title: project.title,
    formatCode: project.format.code,
    creationDate: project.creationDate,
    trackCount: project.tracks.length,
    totalDurationSeconds,
    isReady: project.isReady(),
    colors: {
      primary: project.primaryColor,
      secondary: project.secondaryColor,
      accent: project.accentColor,
    },
  };
}

export function toProjectListResponse(list: ProjectList): ProjectListResponse {
  return {
    projects: list.projects.map(toProjectSummary),
    counts: list.counts,
    page: list.page,
    pageCount: list.pageCount,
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
