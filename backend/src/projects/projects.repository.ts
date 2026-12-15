import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isListeningSide } from '../tracks/listening-side.js';
import { Track } from '../tracks/track.js';
import { Format } from './format.js';
import { NEW_PROJECT_SETTINGS, NEW_STICKER_SETTINGS } from './new-project.js';
import { Project } from './project.js';

export type NewProject = {
  ownerId: number;
  title: string;
  formatCode: string;
  creationDate: Date;
};

// Les colonnes d'un projet dont le domaine a besoin : le projet, son format et sa liste dans l'ordre.
const PROJECT_COLUMNS = {
  id: true,
  ownerId: true,
  title: true,
  modificationDate: true,
  format: { select: { code: true, sideCapacitySeconds: true } },
  tracks: {
    select: {
      id: true,
      position: true,
      title: true,
      artist: true,
      durationSeconds: true,
      listeningSide: true,
    },
    orderBy: { position: 'asc' },
  },
} as const;

type TrackRow = {
  id: number;
  position: number;
  title: string;
  artist: string;
  durationSeconds: number;
  listeningSide: string;
};

type ProjectRow = {
  id: number;
  ownerId: number;
  title: string;
  modificationDate: Date;
  format: { code: string; sideCapacitySeconds: number };
  tracks: TrackRow[];
};

// Traduit une ligne de t_tracks en objet du domaine.
function toTrack(row: TrackRow): Track {
  // la base n'accepte que A et B : cette vérification le rend visible à TypeScript
  if (!isListeningSide(row.listeningSide)) {
    throw new Error(`Face d'écoute inconnue : ${row.listeningSide}`);
  }
  return new Track({
    id: row.id,
    position: row.position,
    title: row.title,
    artist: row.artist,
    durationSeconds: row.durationSeconds,
    listeningSide: row.listeningSide,
  });
}

// Traduit un projet lu en base, avec son format et sa liste, en objet du domaine.
function toProject(row: ProjectRow): Project {
  return new Project({
    id: row.id,
    ownerId: row.ownerId,
    title: row.title,
    modificationDate: row.modificationDate,
    format: new Format(row.format.code, row.format.sideCapacitySeconds),
    tracks: row.tracks.map(toTrack),
  });
}

// Seul point d'accès aux projets dans la base : un projet s'y lit et s'y écrit avec ses
// parties composées (morceaux, étiquettes).
@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Crée un projet, avec les réglages d'un nouveau projet, et ses deux étiquettes, d'un seul
  // tenant : une écriture imbriquée de Prisma est une transaction. Renvoie son identifiant,
  // ou null si son propriétaire a déjà un projet de ce titre.
  async createProject(newProject: NewProject): Promise<number | null> {
    try {
      const project = await this.prisma.project.create({
        data: {
          owner: { connect: { id: newProject.ownerId } },
          format: { connect: { code: newProject.formatCode } },
          title: newProject.title,
          creationDate: newProject.creationDate,
          modificationDate: newProject.creationDate,
          // le titre imprimé sur la J-card part du titre du projet
          jcardTitle: newProject.title,
          ...NEW_PROJECT_SETTINGS,
          stickers: {
            create: [
              { side: 'A', ...NEW_STICKER_SETTINGS },
              { side: 'B', ...NEW_STICKER_SETTINGS },
            ],
          },
        },
        select: { id: true },
      });
      return project.id;
    } catch (error) {
      // C'est la base qui tranche, par sa contrainte d'unicité (propriétaire, titre),
      // même si deux créations du même titre arrivent en même temps.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return null;
      }
      throw error;
    }
  }

  // Le projet, son format et sa liste dans l'ordre ; null s'il n'existe pas.
  async findProject(id: number): Promise<Project | null> {
    const row = await this.prisma.project.findUnique({
      where: { id },
      select: PROJECT_COLUMNS,
    });
    if (row === null) {
      return null;
    }
    return toProject(row);
  }

  // Enregistre la liste des titres d'un projet d'un seul tenant, et renvoie le projet relu dans
  // sa nouvelle version. Renvoie null, sans rien enregistrer, si le projet n'est plus à la version
  // attendue : un autre appareil l'a enregistré entre-temps.
  // Les morceaux retirés sont supprimés, les autres mis à jour, les nouveaux créés. L'unicité
  // des positions n'est vérifiée qu'à la fin de la transaction (migration
  // deferrable_track_position) : l'ordre des écritures est libre.
  async saveTracks(
    project: Project,
    expectedModificationDate: Date,
  ): Promise<Project | null> {
    const keptTrackIds: number[] = [];
    for (const track of project.tracks) {
      if (track.id !== null) {
        keptTrackIds.push(track.id);
      }
    }
    return this.prisma.$transaction(async (transaction) => {
      // C'est la base qui tranche : la version n'avance que si elle est encore celle attendue.
      // De deux enregistrements simultanés, le second attend le premier, puis ne la trouve plus.
      const versionUpdate = await transaction.project.updateMany({
        where: { id: project.id, modificationDate: expectedModificationDate },
        data: { modificationDate: new Date() },
      });
      if (versionUpdate.count === 0) {
        return null;
      }
      await transaction.track.deleteMany({
        where: { projectId: project.id, id: { notIn: keptTrackIds } },
      });
      for (const track of project.tracks) {
        const values = {
          position: track.position,
          title: track.title,
          artist: track.artist,
          durationSeconds: track.durationSeconds,
          listeningSide: track.listeningSide,
        };
        if (track.id === null) {
          await transaction.track.create({
            data: { projectId: project.id, ...values },
            select: { id: true },
          });
        } else {
          // un morceau n'est mis à jour que dans son propre projet
          await transaction.track.update({
            where: { id: track.id, projectId: project.id },
            data: values,
            select: { id: true },
          });
        }
      }
      // le projet relu, avec les identifiants des nouveaux morceaux et sa nouvelle version
      const row = await transaction.project.findUniqueOrThrow({
        where: { id: project.id },
        select: PROJECT_COLUMNS,
      });
      return toProject(row);
    });
  }
}
