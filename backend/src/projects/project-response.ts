import type { Response } from 'express';
import type { ElementPlacement, NatureValues } from '../elements/element.js';
import type { WindowShape } from '../stickers/sticker-shape.js';
import { ListeningSide } from '../tracks/listening-side.js';
import type { FlapType, InsertType, PanelCount } from './jcard-shape.js';
import { projectETag } from './project-version.js';
import { Project } from './project.js';
import type { ProjectCounts } from './projects.repository.js';
import type { ProjectList } from './projects.service.js';
import type { TypeSet } from './type-set.js';

// Ce que l'API renvoie d'un projet : ce que l'écran affiche, sans son propriétaire.
export type ProjectResponse = {
  id: number;
  title: string;
  format: { code: string; sideCapacitySeconds: number };
  // la J-card : son titre imprimé, ses mentions, son jeu typographique, ses couleurs
  // et les options de ses listes des titres
  jcardTitle: string;
  jcardNotes: string | null;
  typeSet: TypeSet;
  colors: { primary: string; secondary: string; accent: string };
  // la forme de la J-card : son insert, son rabat et son nombre de volets
  insertType: InsertType;
  flapType: FlapType;
  panelCount: PanelCount;
  numberedTracklist: boolean;
  showDurations: boolean;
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
  // les étiquettes A et B : leur couleur de fond et leur fenêtre
  stickers: {
    side: ListeningSide;
    backgroundColor: string;
    windowShape: WindowShape;
  }[];
  // les éléments de la J-card et des étiquettes, du fond vers le dessus, avec leurs alertes :
  // à cheval sur un pli ou sur la fenêtre d'une étiquette, à moins de 3 mm d'un bord, d'un pli,
  // d'un trou ou d'une fenêtre, ou d'une définition trop faible
  elements: (ElementPlacement &
    NatureValues & {
      crossesFold: boolean;
      crossesWindow: boolean;
      leavesSafeArea: boolean;
      lowResolution: boolean;
    })[];
};

export function toProjectResponse(project: Project): ProjectResponse {
  return {
    id: project.id,
    title: project.title,
    format: {
      code: project.format.code,
      sideCapacitySeconds: project.format.sideCapacitySeconds,
    },
    jcardTitle: project.jcardTitle,
    jcardNotes: project.jcardNotes,
    typeSet: project.typeSet,
    colors: { ...project.palette },
    insertType: project.insertType,
    flapType: project.flapType,
    panelCount: project.panelCount,
    numberedTracklist: project.numberedTracklist,
    showDurations: project.showDurations,
    tracks: project.tracks.map((track) => ({
      id: track.id,
      position: track.position,
      title: track.title,
      artist: track.artist,
      durationSeconds: track.durationSeconds,
      listeningSide: track.listeningSide,
    })),
    stickers: project.stickers.map((sticker) => ({
      side: sticker.side,
      backgroundColor: sticker.backgroundColor,
      windowShape: sticker.windowShape,
    })),
    elements: project.elements.map((element) => ({
      ...element.values(),
      crossesFold: element.crossesFold(project),
      crossesWindow: element.crossesWindow(project),
      leavesSafeArea: element.leavesSafeArea(project),
      lowResolution: element.isLowResolution(),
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
    colors: { ...project.palette },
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
