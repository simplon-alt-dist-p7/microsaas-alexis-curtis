import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isListeningSide } from '../tracks/listening-side.js';
import { Track } from '../tracks/track.js';
import { Format } from './format.js';
import { type ProjectFilter } from './project-filter.js';
import { NEW_PROJECT_SETTINGS, NEW_STICKER_SETTINGS } from './new-project.js';
import { Project } from './project.js';

export type NewProject = {
  ownerId: number;
  title: string;
  formatCode: string;
  creationDate: Date;
};

// Les colonnes d'un projet dont le domaine a besoin : le projet, son format, les couleurs
// de sa J-card, sa liste dans l'ordre et le nombre de ses exports.
const PROJECT_COLUMNS = {
  id: true,
  ownerId: true,
  title: true,
  creationDate: true,
  modificationDate: true,
  format: { select: { code: true, sideCapacitySeconds: true } },
  primaryColor: true,
  secondaryColor: true,
  accentColor: true,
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
  _count: { select: { exports: true } },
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
  creationDate: Date;
  modificationDate: Date;
  format: { code: string; sideCapacitySeconds: number };
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tracks: TrackRow[];
  _count: { exports: number };
};

// Les effectifs de « Mes projets », un par filtre.
export type ProjectCounts = { all: number; draft: number; ready: number };

// La condition qui retient les projets d'un filtre. Un projet prêt a au moins un export
// (Project.isReady) ; un brouillon n'en a aucun.
function exportsCondition(filter: ProjectFilter): Prisma.ProjectWhereInput {
  if (filter === 'ready') {
    return { exports: { some: {} } };
  }
  if (filter === 'draft') {
    return { exports: { none: {} } };
  }
  return {};
}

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
    creationDate: row.creationDate,
    modificationDate: row.modificationDate,
    format: new Format(row.format.code, row.format.sideCapacitySeconds),
    primaryColor: row.primaryColor,
    secondaryColor: row.secondaryColor,
    accentColor: row.accentColor,
    tracks: row.tracks.map(toTrack),
    exportCount: row._count.exports,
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

  // Une page des projets d'un utilisateur, du plus récemment modifié au plus ancien, et les
  // effectifs de ses trois filtres. Les trois lectures se font dans une même transaction :
  // la page et les effectifs décrivent la base au même instant.
  async findProjectsByUser(
    ownerId: number,
    filter: ProjectFilter,
    page: number,
    projectsPerPage: number,
  ): Promise<{ projects: Project[]; counts: ProjectCounts }> {
    const [rows, allCount, readyCount] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where: { ownerId, ...exportsCondition(filter) },
        // l'identifiant départage deux projets modifiés au même instant : l'ordre ne change
        // pas d'une page à l'autre
        orderBy: [{ modificationDate: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * projectsPerPage,
        take: projectsPerPage,
        select: PROJECT_COLUMNS,
      }),
      this.prisma.project.count({ where: { ownerId } }),
      this.prisma.project.count({
        where: { ownerId, ...exportsCondition('ready') },
      }),
    ]);
    return {
      projects: rows.map(toProject),
      counts: {
        all: allCount,
        draft: allCount - readyCount,
        ready: readyCount,
      },
    };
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
