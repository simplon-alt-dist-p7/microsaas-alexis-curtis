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

type TrackRow = {
  position: number;
  title: string;
  artist: string;
  durationSeconds: number;
  listeningSide: string;
};

// Traduit une ligne de t_tracks en objet du domaine.
function toTrack(row: TrackRow): Track {
  // la base n'accepte que A et B : cette vérification le rend visible à TypeScript
  if (!isListeningSide(row.listeningSide)) {
    throw new Error(`Face d'écoute inconnue : ${row.listeningSide}`);
  }
  return new Track(
    row.position,
    row.title,
    row.artist,
    row.durationSeconds,
    row.listeningSide,
  );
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
      select: {
        id: true,
        ownerId: true,
        title: true,
        format: { select: { code: true, sideCapacitySeconds: true } },
        tracks: {
          select: {
            position: true,
            title: true,
            artist: true,
            durationSeconds: true,
            listeningSide: true,
          },
          orderBy: { position: 'asc' },
        },
      },
    });
    if (row === null) {
      return null;
    }
    return new Project({
      id: row.id,
      ownerId: row.ownerId,
      title: row.title,
      format: new Format(row.format.code, row.format.sideCapacitySeconds),
      tracks: row.tracks.map(toTrack),
    });
  }
}
