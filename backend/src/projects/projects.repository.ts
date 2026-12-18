import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import {
  type Element,
  Image,
  isDisplayedData,
  isSurface,
  LinkedBlock,
  Text,
} from '../elements/element.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Sticker } from '../stickers/sticker.js';
import { isWindowShape } from '../stickers/sticker-shape.js';
import { isListeningSide } from '../tracks/listening-side.js';
import { Track } from '../tracks/track.js';
import { Format } from './format.js';
import { isFlapType, isInsertType, isPanelCount } from './jcard-shape.js';
import { type ProjectFilter } from './project-filter.js';
import {
  NEW_PROJECT_SETTINGS,
  NEW_STICKER_SETTINGS,
  newProjectElements,
} from './new-project.js';
import { Project } from './project.js';
import { isTypeSet } from './type-set.js';

export type NewProject = {
  ownerId: number;
  title: string;
  formatCode: string;
  creationDate: Date;
};

// Les colonnes d'un projet dont le domaine a besoin : le projet, son format, les réglages de
// sa J-card, sa liste dans l'ordre, ses étiquettes A et B, ses éléments du fond vers le dessus et
// le nombre de ses exports.
const PROJECT_COLUMNS = {
  id: true,
  ownerId: true,
  title: true,
  creationDate: true,
  modificationDate: true,
  format: { select: { code: true, sideCapacitySeconds: true } },
  jcardTitle: true,
  jcardNotes: true,
  primaryColor: true,
  secondaryColor: true,
  accentColor: true,
  typeSet: true,
  insertType: true,
  flapType: true,
  panelCount: true,
  numberedTracklist: true,
  showDurations: true,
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
  stickers: {
    select: { side: true, backgroundColor: true, windowShape: true },
    orderBy: { side: 'asc' },
  },
  elements: {
    select: {
      number: true,
      type: true,
      surface: true,
      posXMm: true,
      posYMm: true,
      widthMm: true,
      heightMm: true,
      rotationDegrees: true,
      stackRank: true,
      displayedData: true,
      content: true,
      visualFile: true,
      darkened: true,
    },
    orderBy: { stackRank: 'asc' },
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

type StickerRow = {
  side: string;
  backgroundColor: string;
  windowShape: string;
};

// Les cotes sont des décimaux en base (numeric) : Prisma les rend en Decimal, pas en nombre.
type ElementRow = {
  number: number;
  type: string;
  surface: string;
  posXMm: Prisma.Decimal;
  posYMm: Prisma.Decimal;
  widthMm: Prisma.Decimal;
  heightMm: Prisma.Decimal;
  rotationDegrees: Prisma.Decimal;
  stackRank: number;
  displayedData: string | null;
  content: string | null;
  visualFile: string | null;
  darkened: boolean | null;
};

type ProjectRow = {
  id: number;
  ownerId: number;
  title: string;
  creationDate: Date;
  modificationDate: Date;
  format: { code: string; sideCapacitySeconds: number };
  jcardTitle: string;
  jcardNotes: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  typeSet: string;
  insertType: string;
  flapType: string;
  panelCount: number;
  numberedTracklist: boolean;
  showDurations: boolean;
  tracks: TrackRow[];
  stickers: StickerRow[];
  elements: ElementRow[];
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

// Traduit une ligne de t_stickers en objet du domaine.
function toSticker(row: StickerRow): Sticker {
  // la base n'accepte que ces valeurs : cette vérification le rend visible à TypeScript
  if (!isListeningSide(row.side) || !isWindowShape(row.windowShape)) {
    throw new Error(`Étiquette inconnue : ${row.side}, ${row.windowShape}`);
  }
  return new Sticker({
    side: row.side,
    backgroundColor: row.backgroundColor,
    windowShape: row.windowShape,
  });
}

// Écrit les deux étiquettes d'un projet dans une transaction, chacune désignée par sa face.
async function writeStickers(
  transaction: Prisma.TransactionClient,
  project: Project,
): Promise<void> {
  for (const sticker of project.stickers) {
    await transaction.sticker.update({
      where: {
        projectId_side: { projectId: project.id, side: sticker.side },
      },
      data: {
        backgroundColor: sticker.backgroundColor,
        windowShape: sticker.windowShape,
      },
      select: { id: true },
    });
  }
}

// Écrit les éléments d'un projet dans une transaction : ceux qu'il n'a plus sont supprimés, les
// autres créés s'ils sont nouveaux ou mis à jour, chacun désigné par son numéro. L'unicité des
// rangs n'est vérifiée qu'à la fin de la transaction (migration deferrable_stack_rank).
async function writeElements(
  transaction: Prisma.TransactionClient,
  project: Project,
): Promise<void> {
  const keptNumbers = project.elements.map((element) => element.number);
  await transaction.element.deleteMany({
    where: { projectId: project.id, number: { notIn: keptNumbers } },
  });
  for (const element of project.elements) {
    const values = element.values();
    await transaction.element.upsert({
      where: {
        projectId_number: { projectId: project.id, number: element.number },
      },
      create: { projectId: project.id, ...values },
      update: values,
      select: { id: true },
    });
  }
}

// Traduit une ligne de t_elements en objet du domaine, selon sa nature : un bloc lié, un texte ou
// une image.
function toElement(row: ElementRow): Element {
  if (!isSurface(row.surface)) {
    throw new Error(`Emplacement inconnu : ${row.surface}`);
  }
  const placement = {
    number: row.number,
    surface: row.surface,
    posXMm: row.posXMm.toNumber(),
    posYMm: row.posYMm.toNumber(),
    widthMm: row.widthMm.toNumber(),
    heightMm: row.heightMm.toNumber(),
    rotationDegrees: row.rotationDegrees.toNumber(),
    stackRank: row.stackRank,
  };
  if (
    row.type === 'linked_block' &&
    row.displayedData !== null &&
    isDisplayedData(row.displayedData)
  ) {
    return new LinkedBlock(placement, row.displayedData);
  }
  if (row.type === 'text' && row.content !== null) {
    return new Text(placement, row.content);
  }
  if (
    row.type === 'image' &&
    row.visualFile !== null &&
    row.darkened !== null
  ) {
    return new Image(placement, row.visualFile, row.darkened);
  }
  throw new Error(`Élément de nature inconnue : ${row.type}`);
}

// Traduit un projet lu en base, avec son format, sa liste et ses éléments, en objet du domaine.
function toProject(row: ProjectRow): Project {
  // la base n'accepte que les trois jeux : cette vérification le rend visible à TypeScript
  if (!isTypeSet(row.typeSet)) {
    throw new Error(`Jeu typographique inconnu : ${row.typeSet}`);
  }
  if (
    !isInsertType(row.insertType) ||
    !isFlapType(row.flapType) ||
    !isPanelCount(row.panelCount)
  ) {
    throw new Error(
      `Forme de J-card inconnue : ${row.insertType}, ${row.flapType}, ${row.panelCount}`,
    );
  }
  return new Project({
    id: row.id,
    ownerId: row.ownerId,
    title: row.title,
    creationDate: row.creationDate,
    modificationDate: row.modificationDate,
    format: new Format(row.format.code, row.format.sideCapacitySeconds),
    jcardTitle: row.jcardTitle,
    jcardNotes: row.jcardNotes,
    primaryColor: row.primaryColor,
    secondaryColor: row.secondaryColor,
    accentColor: row.accentColor,
    typeSet: row.typeSet,
    insertType: row.insertType,
    flapType: row.flapType,
    panelCount: row.panelCount,
    numberedTracklist: row.numberedTracklist,
    showDurations: row.showDurations,
    tracks: row.tracks.map(toTrack),
    stickers: row.stickers.map(toSticker),
    elements: row.elements.map(toElement),
    exportCount: row._count.exports,
  });
}

// Seul point d'accès aux projets dans la base : un projet s'y lit et s'y écrit avec ses
// parties composées (morceaux, étiquettes, éléments).
@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Crée un projet, avec les réglages d'un nouveau projet, ses deux étiquettes et ses éléments de
  // départ, d'un seul tenant : une écriture imbriquée de Prisma est une transaction. Renvoie son
  // identifiant, ou null si son propriétaire a déjà un projet de ce titre.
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
          elements: {
            create: newProjectElements().map((element) => element.values()),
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

  // Le projet, son format, sa liste dans l'ordre et ses éléments ; null s'il n'existe pas.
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

  // Enregistre les réglages de la J-card d'un projet et la place de ses éléments, que sa forme a
  // pu décaler, d'un seul tenant ; renvoie le projet relu dans sa nouvelle version. Renvoie null,
  // sans rien enregistrer, si le projet n'est plus à la version attendue.
  async saveJcard(
    project: Project,
    expectedModificationDate: Date,
  ): Promise<Project | null> {
    return this.prisma.$transaction(async (transaction) => {
      // Les réglages ne s'écrivent, et la version n'avance, que si elle est encore celle
      // attendue : c'est la base qui tranche entre deux enregistrements simultanés.
      const update = await transaction.project.updateMany({
        where: { id: project.id, modificationDate: expectedModificationDate },
        data: {
          modificationDate: new Date(),
          jcardTitle: project.jcardTitle,
          jcardNotes: project.jcardNotes,
          primaryColor: project.palette.primary,
          secondaryColor: project.palette.secondary,
          accentColor: project.palette.accent,
          typeSet: project.typeSet,
          insertType: project.insertType,
          flapType: project.flapType,
          panelCount: project.panelCount,
          numberedTracklist: project.numberedTracklist,
          showDurations: project.showDurations,
        },
      });
      if (update.count === 0) {
        return null;
      }
      // seuls les éléments de la J-card bougent avec sa forme
      for (const element of project.elements) {
        if (!element.isOnJcard()) {
          continue;
        }
        await transaction.element.update({
          where: {
            projectId_number: { projectId: project.id, number: element.number },
          },
          data: { posXMm: element.posXMm, posYMm: element.posYMm },
          select: { id: true },
        });
      }
      const row = await transaction.project.findUniqueOrThrow({
        where: { id: project.id },
        select: PROJECT_COLUMNS,
      });
      return toProject(row);
    });
  }

  // Enregistre les éléments d'un projet d'un seul tenant : les nouveaux, le cadre, la rotation, le
  // rang et le contenu des autres, et la suppression de ceux qu'il n'a plus ; renvoie le projet
  // relu dans sa nouvelle version.
  // Renvoie null, sans rien enregistrer, si le projet n'est plus à la version attendue.
  // L'unicité des rangs n'est vérifiée qu'à la fin de la transaction (migration
  // deferrable_stack_rank) : l'ordre des écritures est libre.
  async saveElements(
    project: Project,
    expectedModificationDate: Date,
  ): Promise<Project | null> {
    return this.prisma.$transaction(async (transaction) => {
      // la version n'avance que si elle est encore celle attendue (voir saveTracks)
      const versionUpdate = await transaction.project.updateMany({
        where: { id: project.id, modificationDate: expectedModificationDate },
        data: { modificationDate: new Date() },
      });
      if (versionUpdate.count === 0) {
        return null;
      }
      await writeElements(transaction, project);
      const row = await transaction.project.findUniqueOrThrow({
        where: { id: project.id },
        select: PROJECT_COLUMNS,
      });
      return toProject(row);
    });
  }

  // Enregistre d'un seul tenant un projet reparti d'un modèle (SPECS § 2.2) : sa palette, son jeu
  // typographique, le fond de ses étiquettes et ses éléments. Renvoie le projet relu dans sa
  // nouvelle version, ou null, sans rien enregistrer, si le projet n'est plus à la version attendue.
  async saveTemplateStart(
    project: Project,
    expectedModificationDate: Date,
  ): Promise<Project | null> {
    return this.prisma.$transaction(async (transaction) => {
      // la version n'avance que si elle est encore celle attendue (voir saveTracks)
      const versionUpdate = await transaction.project.updateMany({
        where: { id: project.id, modificationDate: expectedModificationDate },
        data: {
          modificationDate: new Date(),
          primaryColor: project.palette.primary,
          secondaryColor: project.palette.secondary,
          accentColor: project.palette.accent,
          typeSet: project.typeSet,
        },
      });
      if (versionUpdate.count === 0) {
        return null;
      }
      await writeStickers(transaction, project);
      await writeElements(transaction, project);
      const row = await transaction.project.findUniqueOrThrow({
        where: { id: project.id },
        select: PROJECT_COLUMNS,
      });
      return toProject(row);
    });
  }

  // Enregistre un export du projet, numéroté après le dernier (RG-31), et renvoie son numéro : le
  // projet a désormais un export, il est prêt. Renvoie null si un autre export a pris ce numéro au
  // même instant : c'est la base qui tranche, par sa contrainte d'unicité.
  async addExport(
    projectId: number,
    pdfFile: string,
    date: Date,
  ): Promise<number | null> {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const last = await transaction.export.aggregate({
          where: { projectId },
          _max: { number: true },
        });
        const number = (last._max.number ?? 0) + 1;
        await transaction.export.create({
          data: { projectId, number, date, pdfFile },
          select: { id: true },
        });
        return number;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return null;
      }
      throw error;
    }
  }

  // Enregistre les deux étiquettes d'un projet, leur couleur de fond et leur fenêtre, et renvoie le
  // projet relu dans sa nouvelle version. Renvoie null, sans rien enregistrer, si le projet n'est
  // plus à la version attendue.
  async saveStickers(
    project: Project,
    expectedModificationDate: Date,
  ): Promise<Project | null> {
    return this.prisma.$transaction(async (transaction) => {
      // la version n'avance que si elle est encore celle attendue (voir saveTracks)
      const versionUpdate = await transaction.project.updateMany({
        where: { id: project.id, modificationDate: expectedModificationDate },
        data: { modificationDate: new Date() },
      });
      if (versionUpdate.count === 0) {
        return null;
      }
      await writeStickers(transaction, project);
      const row = await transaction.project.findUniqueOrThrow({
        where: { id: project.id },
        select: PROJECT_COLUMNS,
      });
      return toProject(row);
    });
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
