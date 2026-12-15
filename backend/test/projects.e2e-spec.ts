import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  createConfirmedAccount,
  FRONTEND_ORIGIN,
  openSession,
} from './factories.js';

const OWNER_EMAIL = 'marie.dubois@example.com';
const OTHER_EMAIL = 'sam.carter@example.com';

type ConnectedUser = { userId: number; sessionToken: string };

// La réponse de GET /projects/:id, telle que les tests la lisent : ses éléments, à part.
type ProjectRead = { elements: { number: number }[] };

// La réponse de GET /projects, telle que les tests la lisent.
type ProjectList = {
  projects: { title: string }[];
  counts: { all: number; draft: number; ready: number };
  page: number;
  pageCount: number;
};

// Test d'intégration des projets : la vraie application et la vraie base de test.
describe('Les projets', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // chaque test part d'une base sans compte ; projets, étiquettes et morceaux partent avec
    await prisma.user.deleteMany();
  });

  afterEach(async () => {
    await app.close();
  });

  // Un utilisateur connecté : son identifiant et le jeton de sa session.
  async function connectedUser(email = OWNER_EMAIL): Promise<ConnectedUser> {
    const userId = await createConfirmedAccount(prisma, email);
    const sessionToken = await openSession(prisma, userId);
    return { userId, sessionToken };
  }

  function createProject(sessionToken: string, form: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/projects')
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${sessionToken}`)
      .send(form);
  }

  function readProject(sessionToken: string, projectId: number | string) {
    return request(app.getHttpServer())
      .get(`/projects/${projectId}`)
      .set('Cookie', `session=${sessionToken}`);
  }

  // L'identifiant du projet de ce titre, lu dans la base.
  async function projectIdOf(title: string): Promise<number> {
    const project = await prisma.project.findFirstOrThrow({
      where: { title },
      select: { id: true },
    });
    return project.id;
  }

  function listProjects(sessionToken: string, query = '') {
    return request(app.getHttpServer())
      .get(`/projects${query}`)
      .set('Cookie', `session=${sessionToken}`);
  }

  // Fixe la date de la dernière modification d'un projet, qui décide de sa place dans la liste.
  async function setModificationDate(
    title: string,
    date: string,
  ): Promise<void> {
    await prisma.project.updateMany({
      where: { title },
      data: { modificationDate: new Date(date) },
    });
  }

  // Enregistre un premier export du projet : il devient prêt.
  async function addExport(title: string): Promise<void> {
    const projectId = await projectIdOf(title);
    await prisma.export.create({
      data: {
        projectId,
        number: 1,
        date: new Date(),
        pdfFile: `exports/${projectId}-1.pdf`,
      },
    });
  }

  describe("La création d'un projet", () => {
    it("crée le projet de l'utilisateur connecté, au format choisi", async () => {
      const { userId, sessionToken } = await connectedUser();

      const response = await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });

      expect(response.status).toBe(201);
      const project = await prisma.project.findFirstOrThrow({
        select: {
          id: true,
          ownerId: true,
          title: true,
          format: { select: { code: true } },
        },
      });
      expect(response.body).toEqual({ id: project.id });
      expect(project).toMatchObject({
        ownerId: userId,
        title: 'Nuit blanche',
        format: { code: 'C60' },
      });
    });

    it('part des réglages du modèle Sombre, avec ses deux étiquettes', async () => {
      const { sessionToken } = await connectedUser();

      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });

      const project = await prisma.project.findFirstOrThrow({
        select: {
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
          stickers: {
            select: {
              side: true,
              backgroundColor: true,
              roundedCorners: true,
              hubHoles: true,
            },
            orderBy: { side: 'asc' },
          },
        },
      });
      const sticker = {
        backgroundColor: '#1A1C1B',
        roundedCorners: true,
        hubHoles: true,
      };
      expect(project).toEqual({
        jcardTitle: 'Nuit blanche',
        jcardNotes: null,
        primaryColor: '#1A1C1B',
        secondaryColor: '#F1F1EE',
        accentColor: '#FFED00',
        typeSet: 'dark',
        insertType: 'jcard',
        flapType: 'standard',
        panelCount: 3,
        numberedTracklist: true,
        showDurations: true,
        stickers: [
          { side: 'A', ...sticker },
          { side: 'B', ...sticker },
        ],
      });
    });

    it('pose les éléments de départ du modèle Sombre, au recto et au verso de la J-card', async () => {
      const { sessionToken } = await connectedUser();

      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });

      const elements = await prisma.element.findMany({
        select: {
          number: true,
          type: true,
          surface: true,
          displayedData: true,
          stackRank: true,
        },
        orderBy: { number: 'asc' },
      });
      const linkedBlock = (
        number: number,
        surface: string,
        displayedData: string,
      ) => ({
        number,
        type: 'linked_block',
        surface,
        displayedData,
        stackRank: number,
      });
      expect(elements).toEqual([
        linkedBlock(1, 'jcard_front', 'title'),
        linkedBlock(2, 'jcard_front', 'duration_a'),
        linkedBlock(3, 'jcard_front', 'title'),
        linkedBlock(4, 'jcard_front', 'tracklist_a'),
        linkedBlock(5, 'jcard_front', 'notes'),
        linkedBlock(6, 'jcard_back', 'tracklist_b'),
      ]);
    });

    it('refuse un format inconnu, sans créer de projet', async () => {
      const { sessionToken } = await connectedUser();

      const response = await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C120',
      });

      expect(response.status).toBe(400);
      expect(await prisma.project.count()).toBe(0);
    });

    it("refuse un titre vide ou fait d'espaces", async () => {
      const { sessionToken } = await connectedUser();

      const response = await createProject(sessionToken, {
        title: '   ',
        formatCode: 'C60',
      });

      expect(response.status).toBe(400);
    });

    it('refuse un second projet du même titre chez le même utilisateur', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });

      const response = await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C90',
      });

      expect(response.status).toBe(409);
      expect(await prisma.project.count()).toBe(1);
    });

    it('accepte le même titre chez deux utilisateurs', async () => {
      const owner = await connectedUser();
      const other = await connectedUser(OTHER_EMAIL);
      await createProject(owner.sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });

      const response = await createProject(other.sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });

      expect(response.status).toBe(201);
    });

    it('répond 401 sans session', async () => {
      const response = await request(app.getHttpServer())
        .post('/projects')
        .set('Origin', FRONTEND_ORIGIN)
        .send({ title: 'Nuit blanche', formatCode: 'C60' });

      expect(response.status).toBe(401);
    });
  });

  describe("La lecture d'un projet", () => {
    it('rend le titre, le format, sa capacité et la liste dans son ordre', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      const projectId = await projectIdOf('Nuit blanche');
      // écrits dans le désordre : la lecture doit les rendre dans l'ordre de la liste
      await prisma.track.createMany({
        data: [
          {
            projectId,
            position: 2,
            title: 'Heroes',
            artist: 'David Bowie',
            durationSeconds: 371,
            listeningSide: 'B',
          },
          {
            projectId,
            position: 1,
            title: 'Lithium',
            artist: 'Nirvana',
            durationSeconds: 257,
            listeningSide: 'A',
          },
        ],
      });

      const trackIds = await prisma.track.findMany({
        where: { projectId },
        select: { id: true },
        orderBy: { position: 'asc' },
      });

      const response = await readProject(sessionToken, projectId);

      const { elements, ...project } = response.body as ProjectRead;
      expect(response.status).toBe(200);
      // les éléments de la J-card sont décrits par le test suivant
      expect(elements).toHaveLength(6);
      expect(project).toEqual({
        id: projectId,
        title: 'Nuit blanche',
        format: { code: 'C60', sideCapacitySeconds: 1800 },
        jcardTitle: 'Nuit blanche',
        jcardNotes: null,
        typeSet: 'dark',
        colors: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
        numberedTracklist: true,
        showDurations: true,
        tracks: [
          {
            id: trackIds[0].id,
            position: 1,
            title: 'Lithium',
            artist: 'Nirvana',
            durationSeconds: 257,
            listeningSide: 'A',
          },
          {
            id: trackIds[1].id,
            position: 2,
            title: 'Heroes',
            artist: 'David Bowie',
            durationSeconds: 371,
            listeningSide: 'B',
          },
        ],
      });
    });

    it('rend les éléments de la J-card dans leur ordre d’empilement, cotes en millimètres', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      const projectId = await projectIdOf('Nuit blanche');
      // l'élément du dessus passe au fond : la lecture suit les rangs, pas les numéros
      await prisma.element.update({
        where: { projectId_number: { projectId, number: 1 } },
        data: { stackRank: 7 },
      });

      const response = await readProject(sessionToken, projectId);

      const { elements } = response.body as ProjectRead;
      expect(elements.map((element) => element.number)).toEqual([
        2, 3, 4, 5, 6, 1,
      ]);
      // une cote décimale de la base revient en nombre
      expect(elements[5]).toEqual({
        number: 1,
        type: 'linked_block',
        displayedData: 'title',
        surface: 'jcard_front',
        posXMm: 5.9,
        posYMm: 30,
        widthMm: 89.6,
        heightMm: 9,
        rotationDegrees: 0,
        stackRank: 7,
      });
    });

    it('pose la version du projet dans l’en-tête ETag', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      const project = await prisma.project.findFirstOrThrow({
        select: { id: true, modificationDate: true },
      });

      const response = await readProject(sessionToken, project.id);

      expect(response.get('ETag')).toBe(
        `"${project.modificationDate.getTime()}"`,
      );
    });

    it("refuse le projet d'un autre utilisateur", async () => {
      const owner = await connectedUser();
      const other = await connectedUser(OTHER_EMAIL);
      await createProject(owner.sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });

      const response = await readProject(
        other.sessionToken,
        await projectIdOf('Nuit blanche'),
      );

      expect(response.status).toBe(403);
    });

    it('répond 404 à un projet inconnu', async () => {
      const { sessionToken } = await connectedUser();

      const response = await readProject(sessionToken, 999_999);

      expect(response.status).toBe(404);
    });

    it("répond 400 à un identifiant qui n'est pas un nombre", async () => {
      const { sessionToken } = await connectedUser();

      const response = await readProject(sessionToken, 'nuit-blanche');

      expect(response.status).toBe(400);
    });
  });

  describe('La liste de mes projets', () => {
    it('rend mes projets, du plus récemment modifié au plus ancien, sans ceux des autres', async () => {
      const owner = await connectedUser();
      const other = await connectedUser(OTHER_EMAIL);
      await createProject(owner.sessionToken, {
        title: 'Été 94',
        formatCode: 'C90',
      });
      await createProject(owner.sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      await createProject(other.sessionToken, {
        title: 'Pour la route',
        formatCode: 'C46',
      });
      await setModificationDate('Été 94', '2026-12-10T10:00:00Z');
      await setModificationDate('Nuit blanche', '2026-12-12T10:00:00Z');

      const response = await listProjects(owner.sessionToken);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        projects: [{ title: 'Nuit blanche' }, { title: 'Été 94' }],
      });
    });

    it('décrit chaque projet : format, titre, date de création, nombre de titres, durée totale, état et couleurs', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      const project = await prisma.project.findFirstOrThrow({
        select: { id: true, creationDate: true },
      });
      await prisma.track.createMany({
        data: [
          {
            projectId: project.id,
            position: 1,
            title: 'Lithium',
            artist: 'Nirvana',
            durationSeconds: 257,
            listeningSide: 'A',
          },
          {
            projectId: project.id,
            position: 2,
            title: 'Heroes',
            artist: 'David Bowie',
            durationSeconds: 371,
            listeningSide: 'B',
          },
        ],
      });
      await addExport('Nuit blanche');

      const response = await listProjects(sessionToken);

      expect(response.body).toEqual({
        projects: [
          {
            id: project.id,
            title: 'Nuit blanche',
            formatCode: 'C60',
            creationDate: project.creationDate.toISOString(),
            trackCount: 2,
            totalDurationSeconds: 628,
            isReady: true,
            // les couleurs de la J-card, pour la pochette de la carte : celles du modèle Sombre
            colors: {
              primary: '#1A1C1B',
              secondary: '#F1F1EE',
              accent: '#FFED00',
            },
          },
        ],
        counts: { all: 1, draft: 0, ready: 1 },
        page: 1,
        pageCount: 1,
      });
    });

    it('filtre les brouillons et les projets prêts, avec leurs effectifs', async () => {
      const { sessionToken } = await connectedUser();
      for (const title of ['Nuit blanche', 'Pour la route', 'Été 94']) {
        await createProject(sessionToken, { title, formatCode: 'C60' });
      }
      await addExport('Nuit blanche');
      await addExport('Été 94');

      const drafts = await listProjects(sessionToken, '?status=draft');
      const ready = await listProjects(sessionToken, '?status=ready');

      const counts = { all: 3, draft: 1, ready: 2 };
      expect(drafts.body).toMatchObject({
        projects: [{ title: 'Pour la route' }],
        counts,
      });
      const readyList = ready.body as ProjectList;
      expect(readyList.counts).toEqual(counts);
      expect(readyList.projects.map((project) => project.title).sort()).toEqual(
        ['Nuit blanche', 'Été 94'].sort(),
      );
    });

    it('découpe la liste en pages de 20 projets', async () => {
      const { sessionToken } = await connectedUser();
      for (let number = 1; number <= 21; number++) {
        await createProject(sessionToken, {
          title: `Mixtape ${number}`,
          formatCode: 'C60',
        });
      }

      const firstPage = (await listProjects(sessionToken)).body as ProjectList;
      const secondPage = (await listProjects(sessionToken, '?page=2'))
        .body as ProjectList;
      const pageAfterTheLast = (await listProjects(sessionToken, '?page=3'))
        .body as ProjectList;

      expect(firstPage.projects).toHaveLength(20);
      expect(firstPage.pageCount).toBe(2);
      expect(secondPage.projects).toHaveLength(1);
      expect(secondPage.page).toBe(2);
      expect(pageAfterTheLast.projects).toHaveLength(0);
    });

    it('rend une liste vide à qui n’a pas encore de projet', async () => {
      const { sessionToken } = await connectedUser();

      const response = await listProjects(sessionToken);

      expect(response.body).toEqual({
        projects: [],
        counts: { all: 0, draft: 0, ready: 0 },
        page: 1,
        pageCount: 1,
      });
    });

    it('refuse un filtre inconnu, une page invalide et un paramètre inconnu', async () => {
      const { sessionToken } = await connectedUser();

      for (const query of [
        '?status=archived',
        '?page=0',
        '?page=deux',
        '?sort=title',
      ]) {
        const response = await listProjects(sessionToken, query);
        expect(response.status).toBe(400);
      }
    });

    it('refuse la liste sans session', async () => {
      const response = await request(app.getHttpServer()).get('/projects');

      expect(response.status).toBe(401);
    });
  });
});
