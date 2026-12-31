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
            select: { side: true, backgroundColor: true, windowShape: true },
            orderBy: { side: 'asc' },
          },
        },
      });
      const sticker = { backgroundColor: '#1A1C1B', windowShape: 'round' };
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

    it('pose les éléments de départ du modèle Sombre, au recto et au verso de la J-card, puis sur les étiquettes', async () => {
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
          visualFile: true,
          darkened: true,
          stackRank: true,
        },
        orderBy: { number: 'asc' },
      });
      const image = (
        number: number,
        surface: string,
        visualFile: string,
        darkened: boolean,
      ) => ({
        number,
        type: 'image',
        surface,
        displayedData: null,
        visualFile,
        darkened,
        stackRank: number,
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
        visualFile: null,
        darkened: null,
        stackRank: number,
      });
      // l'image de couverture tout au fond, assombrie, puis la barre au-dessus du titre ; sur
      // chaque étiquette, le badge de sa face, le titre, les mentions et la durée de la face
      expect(elements).toEqual([
        image(1, 'jcard_front', 'library/grain', true),
        image(2, 'jcard_front', 'library/bar', false),
        linkedBlock(3, 'jcard_front', 'title'),
        linkedBlock(4, 'jcard_front', 'duration_a'),
        linkedBlock(5, 'jcard_front', 'title'),
        linkedBlock(6, 'jcard_front', 'tracklist_a'),
        linkedBlock(7, 'jcard_front', 'notes'),
        linkedBlock(8, 'jcard_back', 'tracklist_b'),
        image(9, 'label_a', 'library/side-a', false),
        linkedBlock(10, 'label_a', 'title'),
        linkedBlock(11, 'label_a', 'notes'),
        linkedBlock(12, 'label_a', 'duration_a'),
        image(13, 'label_b', 'library/side-b', false),
        linkedBlock(14, 'label_b', 'title'),
        linkedBlock(15, 'label_b', 'notes'),
        linkedBlock(16, 'label_b', 'duration_b'),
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
      // les éléments sont décrits par les tests suivants
      expect(elements).toHaveLength(16);
      expect(project).toEqual({
        id: projectId,
        title: 'Nuit blanche',
        format: { code: 'C60', sideCapacitySeconds: 1800 },
        jcardTitle: 'Nuit blanche',
        jcardNotes: null,
        typeSet: 'dark',
        colors: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
        insertType: 'jcard',
        flapType: 'standard',
        panelCount: 3,
        numberedTracklist: true,
        showDurations: true,
        stickers: [
          { side: 'A', backgroundColor: '#1A1C1B', windowShape: 'round' },
          { side: 'B', backgroundColor: '#1A1C1B', windowShape: 'round' },
        ],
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

    it('rend les éléments dans leur ordre d’empilement, cotes en millimètres', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      const projectId = await projectIdOf('Nuit blanche');
      // le titre de la façade passe tout devant : la lecture suit les rangs, pas les numéros
      await prisma.element.update({
        where: { projectId_number: { projectId, number: 3 } },
        data: { stackRank: 17 },
      });

      const response = await readProject(sessionToken, projectId);

      const { elements } = response.body as ProjectRead;
      expect(elements.map((element) => element.number)).toEqual([
        1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 3,
      ]);
      // une cote décimale de la base revient en nombre
      expect(elements[15]).toEqual({
        number: 3,
        type: 'linked_block',
        displayedData: 'title',
        surface: 'jcard_front',
        posXMm: 5.9,
        posYMm: 30,
        widthMm: 89.6,
        heightMm: 9,
        rotationDegrees: 0,
        stackRank: 17,
        // tenu sur la façade, à 3 mm de ses bords ; un bloc lié n'a pas de définition
        crossesFold: false,
        crossesWindow: false,
        leavesSafeArea: false,
        lowResolution: false,
      });
    });

    it('ne signale aucun élément de départ, sur la J-card comme sur les étiquettes', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      const projectId = await projectIdOf('Nuit blanche');

      const response = await readProject(sessionToken, projectId);

      const { elements } = response.body as {
        elements: {
          crossesFold: boolean;
          crossesWindow: boolean;
          leavesSafeArea: boolean;
        }[];
      };
      for (const element of elements) {
        expect(element).toMatchObject({
          crossesFold: false,
          crossesWindow: false,
          leavesSafeArea: false,
        });
      }
    });

    it('signale un élément à cheval sur un pli, et donc hors de sa zone sûre', async () => {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      const projectId = await projectIdOf('Nuit blanche');
      // le titre de la façade descend sur le pli de la façade et du dos, à 65 mm
      await prisma.element.update({
        where: { projectId_number: { projectId, number: 3 } },
        data: { posYMm: 60 },
      });

      const response = await readProject(sessionToken, projectId);

      const { elements } = response.body as {
        elements: {
          number: number;
          crossesFold: boolean;
          leavesSafeArea: boolean;
        }[];
      };
      expect(elements.find((element) => element.number === 3)).toMatchObject({
        crossesFold: true,
        leavesSafeArea: true,
      });
      expect(elements.find((element) => element.number === 4)).toMatchObject({
        crossesFold: false,
        leavesSafeArea: false,
      });
      // l'image de couverture va jusqu'aux bords de la façade : une image n'est jamais signalée
      expect(elements.find((element) => element.number === 1)).toMatchObject({
        crossesFold: false,
        leavesSafeArea: false,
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
  describe('Les réglages de la J-card', () => {
    // Les réglages d'un projet à sa création, avec son titre : le titre imprimé reprend
    // celui du projet, sans mentions, et la liste est numérotée avec les durées.
    const SETTINGS_AT_CREATION = {
      title: 'Nuit blanche',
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
    };

    // Les ordonnées des éléments de départ de la J-card, du premier au huitième : l'image de
    // couverture, la barre, le titre, la durée de la face A, le titre du dos, la liste de la face A
    // et les mentions au recto ; la liste de la face B au verso.
    const JCARD_ORDINATES_AT_CREATION = [0, 23, 30, 55.3, 68.75, 80.5, 80.5, 6];
    // Puis ceux de chaque étiquette : le badge, le titre, les mentions et la durée.
    const STICKER_ORDINATES_AT_CREATION = [
      19.55, 5, 34.56, 34.56, 19.55, 5, 34.56, 34.56,
    ];
    const ORDINATES_AT_CREATION = [
      ...JCARD_ORDINATES_AT_CREATION,
      ...STICKER_ORDINATES_AT_CREATION,
    ];

    // Un projet « Nuit blanche » de l'utilisateur connecté : la session et l'identifiant.
    async function ownProject(): Promise<{
      sessionToken: string;
      projectId: number;
    }> {
      const { sessionToken } = await connectedUser();
      await createProject(sessionToken, {
        title: 'Nuit blanche',
        formatCode: 'C60',
      });
      return { sessionToken, projectId: await projectIdOf('Nuit blanche') };
    }

    // La version du projet que garde la base, écrite comme dans l'en-tête ETag.
    async function currentVersion(projectId: number): Promise<string> {
      const project = await prisma.project.findUniqueOrThrow({
        where: { id: projectId },
        select: { modificationDate: true },
      });
      return `"${project.modificationDate.getTime()}"`;
    }

    // Une modification des réglages, comme l'envoie le front : avec la session, l'origine du
    // front et la version du projet (If-Match). Sans version donnée, la dernière ; null : aucune.
    async function updateProject(
      sessionToken: string,
      projectId: number,
      changes: object,
      version?: string | null,
    ): Promise<request.Response> {
      const call = request(app.getHttpServer())
        .patch(`/projects/${projectId}`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('Cookie', `session=${sessionToken}`);
      const ifMatch =
        version === undefined ? await currentVersion(projectId) : version;
      if (ifMatch !== null) {
        call.set('If-Match', ifMatch);
      }
      return await call.send(changes);
    }

    // Les réglages tels que la base les garde, avec le titre du projet.
    function savedSettings(projectId: number) {
      return prisma.project.findUniqueOrThrow({
        where: { id: projectId },
        select: {
          title: true,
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
        },
      });
    }

    // L'ordonnée de chaque élément, du premier au dernier, telle que la base la garde.
    async function savedOrdinates(projectId: number): Promise<number[]> {
      const elements = await prisma.element.findMany({
        where: { projectId },
        select: { posYMm: true },
        orderBy: { number: 'asc' },
      });
      return elements.map((element) => element.posYMm.toNumber());
    }

    it('change le titre imprimé et les mentions, sans toucher au titre du projet', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        jcardTitle: 'NUIT\nBLANCHE',
        jcardNotes: 'Pour Théo — été 2026',
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        title: 'Nuit blanche',
        jcardTitle: 'NUIT\nBLANCHE',
        jcardNotes: 'Pour Théo — été 2026',
      });
      expect(await savedSettings(projectId)).toMatchObject({
        title: 'Nuit blanche',
        jcardTitle: 'NUIT\nBLANCHE',
        jcardNotes: 'Pour Théo — été 2026',
      });
    });

    it('change les options de toutes les listes des titres', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        numberedTracklist: false,
        showDurations: false,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        numberedTracklist: false,
        showDurations: false,
      });
      expect(await savedSettings(projectId)).toMatchObject({
        numberedTracklist: false,
        showDurations: false,
      });
    });

    it('change le jeu typographique du projet', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        typeSet: 'white',
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ typeSet: 'white' });
      expect(await savedSettings(projectId)).toMatchObject({
        typeSet: 'white',
      });
    });

    it('refuse un jeu typographique inconnu ou effacé, sans rien changer', async () => {
      const { sessionToken, projectId } = await ownProject();
      const invalidChanges = [
        { typeSet: 'comic' },
        { typeSet: 'Dark' },
        { typeSet: null },
      ];

      for (const changes of invalidChanges) {
        const response = await updateProject(sessionToken, projectId, changes);
        expect(response.status, JSON.stringify(changes)).toBe(400);
      }
      expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
    });

    it('change la palette du projet : le fond, le texte et l’accent ensemble', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        colors: { primary: '#FFED00', secondary: '#1A1C1B', accent: '#B81211' },
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        colors: { primary: '#FFED00', secondary: '#1A1C1B', accent: '#B81211' },
      });
      expect(await savedSettings(projectId)).toMatchObject({
        primaryColor: '#FFED00',
        secondaryColor: '#1A1C1B',
        accentColor: '#B81211',
      });
    });

    it('refuse une palette incomplète, une couleur mal écrite ou une couleur inconnue, sans rien changer', async () => {
      const { sessionToken, projectId } = await ownProject();
      const palette = {
        primary: '#FFED00',
        secondary: '#1A1C1B',
        accent: '#B81211',
      };
      const invalidChanges = [
        { colors: { primary: '#FFED00', secondary: '#1A1C1B' } },
        { colors: { ...palette, primary: '#ffed00' } },
        { colors: { ...palette, secondary: 'noir' } },
        { colors: { ...palette, accent: '#B8121' } },
        { colors: { ...palette, border: '#000000' } },
        { colors: '#FFED00' },
        { colors: null },
      ];

      for (const changes of invalidChanges) {
        const response = await updateProject(sessionToken, projectId, changes);
        expect(response.status, JSON.stringify(changes)).toBe(400);
      }
      expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
    });

    it('ne change que les réglages envoyés', async () => {
      const { sessionToken, projectId } = await ownProject();

      await updateProject(sessionToken, projectId, { showDurations: false });

      expect(await savedSettings(projectId)).toEqual({
        ...SETTINGS_AT_CREATION,
        showDurations: false,
      });
    });

    it('ôte les espaces autour des textes, et n’enregistre pas des mentions vides', async () => {
      const { sessionToken, projectId } = await ownProject();
      await updateProject(sessionToken, projectId, { jcardNotes: 'Pour Théo' });

      await updateProject(sessionToken, projectId, {
        jcardTitle: '  NUIT BLANCHE  ',
        jcardNotes: '   ',
      });

      expect(await savedSettings(projectId)).toMatchObject({
        jcardTitle: 'NUIT BLANCHE',
        jcardNotes: null,
      });
    });

    it('efface les mentions', async () => {
      const { sessionToken, projectId } = await ownProject();
      await updateProject(sessionToken, projectId, { jcardNotes: 'Pour Théo' });

      const response = await updateProject(sessionToken, projectId, {
        jcardNotes: null,
      });

      expect(response.status).toBe(200);
      expect(await savedSettings(projectId)).toMatchObject({
        jcardNotes: null,
      });
    });

    it('accepte un titre imprimé de 100 caractères et des mentions de 500', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        jcardTitle: 'T'.repeat(100),
        jcardNotes: 'M'.repeat(500),
      });

      expect(response.status).toBe(200);
    });

    it('refuse un titre imprimé vide, trop long ou effacé, des mentions trop longues et une option qui n’est ni oui ni non, sans rien changer', async () => {
      const { sessionToken, projectId } = await ownProject();
      const invalidChanges = [
        { jcardTitle: '' },
        { jcardTitle: '   ' },
        { jcardTitle: 'T'.repeat(101) },
        { jcardTitle: null },
        { jcardNotes: 'M'.repeat(501) },
        { numberedTracklist: 'non' },
        { showDurations: null },
      ];

      for (const changes of invalidChanges) {
        const response = await updateProject(sessionToken, projectId, changes);
        expect(response.status, JSON.stringify(changes)).toBe(400);
      }
      expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
    });

    it('ajoute deux volets au-dessus de la façade : les éléments de la J-card descendent d’autant', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        panelCount: 5,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ panelCount: 5 });
      // 63,4125 et 61,825 mm de volets intérieurs, soit 125,2375 mm, gardés au centième ; les
      // étiquettes ne bougent pas
      expect(await savedOrdinates(projectId)).toEqual([
        125.24,
        148.24,
        155.24,
        180.54,
        193.99,
        205.74,
        205.74,
        131.24,
        ...STICKER_ORDINATES_AT_CREATION,
      ]);
    });

    it('rend leur place aux éléments quand la J-card repasse à 3 volets', async () => {
      const { sessionToken, projectId } = await ownProject();
      await updateProject(sessionToken, projectId, { panelCount: 5 });

      await updateProject(sessionToken, projectId, { panelCount: 3 });

      expect(await savedOrdinates(projectId)).toEqual(ORDINATES_AT_CREATION);
    });

    it('passe en U-card, puis au rabat court, sans déplacer les éléments', async () => {
      const { sessionToken, projectId } = await ownProject();

      await updateProject(sessionToken, projectId, { insertType: 'ucard' });
      await updateProject(sessionToken, projectId, { flapType: 'short' });

      expect(await savedSettings(projectId)).toMatchObject({
        insertType: 'ucard',
        flapType: 'short',
        panelCount: 3,
      });
      expect(await savedOrdinates(projectId)).toEqual(ORDINATES_AT_CREATION);
    });

    it('refuse de retirer un volet qui porte un élément (409), sans rien changer', async () => {
      const { sessionToken, projectId } = await ownProject();
      await updateProject(sessionToken, projectId, { panelCount: 4 });
      // le titre de la façade posé sur le volet intérieur, comme le permettra l'éditeur
      await prisma.element.updateMany({
        where: { projectId, number: 3 },
        data: { posYMm: 10 },
      });

      const response = await updateProject(sessionToken, projectId, {
        panelCount: 3,
        jcardTitle: 'NUIT BLANCHE',
      });

      expect(response.status).toBe(409);
      expect(await savedSettings(projectId)).toMatchObject({
        panelCount: 4,
        jcardTitle: 'Nuit blanche',
      });
      expect(await savedOrdinates(projectId)).toEqual([
        63.41,
        86.41,
        10,
        118.71,
        132.16,
        143.91,
        143.91,
        69.41,
        ...STICKER_ORDINATES_AT_CREATION,
      ]);
    });

    it('refuse un insert, un rabat ou un nombre de volets inconnus, sans rien changer', async () => {
      const { sessionToken, projectId } = await ownProject();
      const invalidChanges = [
        { insertType: 'ocard' },
        { insertType: null },
        { flapType: 'long' },
        { panelCount: 6 },
        { panelCount: '4' },
        { panelCount: null },
      ];

      for (const changes of invalidChanges) {
        const response = await updateProject(sessionToken, projectId, changes);
        expect(response.status, JSON.stringify(changes)).toBe(400);
      }
      expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
    });

    it('refuse un réglage inconnu, comme le propriétaire du projet', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        ownerId: 2,
      });

      expect(response.status).toBe(400);
    });

    it("refuse de régler le projet d'un autre utilisateur, sans rien changer", async () => {
      const { projectId } = await ownProject();
      const other = await connectedUser(OTHER_EMAIL);

      const response = await updateProject(other.sessionToken, projectId, {
        jcardTitle: 'PIRATE',
      });

      expect(response.status).toBe(403);
      expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
    });

    it('répond 404 à un projet inconnu', async () => {
      const { sessionToken } = await connectedUser();

      const response = await updateProject(
        sessionToken,
        999_999,
        { jcardTitle: 'NUIT BLANCHE' },
        '"1"',
      );

      expect(response.status).toBe(404);
    });

    it('répond 401 sans session', async () => {
      const { projectId } = await ownProject();

      const response = await request(app.getHttpServer())
        .patch(`/projects/${projectId}`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('If-Match', await currentVersion(projectId))
        .send({ jcardTitle: 'NUIT BLANCHE' });

      expect(response.status).toBe(401);
    });

    it('refuse une modification partie d’une version dépassée, sans rien changer', async () => {
      const { sessionToken, projectId } = await ownProject();
      const versionReadByThisDevice = await currentVersion(projectId);
      // un autre appareil enregistre entre-temps
      await updateProject(sessionToken, projectId, { jcardNotes: 'Pour Théo' });

      const response = await updateProject(
        sessionToken,
        projectId,
        { jcardTitle: 'NUIT BLANCHE' },
        versionReadByThisDevice,
      );

      expect(response.status).toBe(412);
      expect(await savedSettings(projectId)).toMatchObject({
        jcardTitle: 'Nuit blanche',
        jcardNotes: 'Pour Théo',
      });
    });

    it('exige la version du projet', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(
        sessionToken,
        projectId,
        { jcardTitle: 'NUIT BLANCHE' },
        null,
      );

      expect(response.status).toBe(428);
      expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
    });

    it('ne laisse passer qu’une de deux modifications simultanées parties de la même version', async () => {
      const { sessionToken, projectId } = await ownProject();
      const version = await currentVersion(projectId);

      // deux appareils enregistrent au même instant, à partir de la même version
      const [first, second] = await Promise.all([
        updateProject(sessionToken, projectId, { jcardNotes: 'Un' }, version),
        updateProject(sessionToken, projectId, { jcardNotes: 'Deux' }, version),
      ]);

      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 412]);
    });

    it('rend la nouvelle version du projet', async () => {
      const { sessionToken, projectId } = await ownProject();

      const response = await updateProject(sessionToken, projectId, {
        showDurations: false,
      });

      expect(response.get('ETag')).toBe(await currentVersion(projectId));
    });

    describe('Repartir d’un modèle', () => {
      // Un départ d'un modèle, comme l'envoie le front : avec la session, l'origine du front et la
      // version du projet (If-Match). Sans version donnée, la dernière.
      async function startFromTemplate(
        sessionToken: string,
        projectId: number,
        body: object,
        version?: string,
      ): Promise<request.Response> {
        return await request(app.getHttpServer())
          .post(`/projects/${projectId}/template`)
          .set('Origin', FRONTEND_ORIGIN)
          .set('Cookie', `session=${sessionToken}`)
          .set('If-Match', version ?? (await currentVersion(projectId)))
          .send(body);
      }

      // Le fond des deux étiquettes, tel que la base le garde.
      async function stickerBackgrounds(projectId: number): Promise<string[]> {
        const stickers = await prisma.sticker.findMany({
          where: { projectId },
          select: { backgroundColor: true },
          orderBy: { side: 'asc' },
        });
        return stickers.map((sticker) => sticker.backgroundColor);
      }

      it('repart du modèle Blanc : palette, jeu, blocs de départ et fond des étiquettes ; la forme et les options restent', async () => {
        const { sessionToken, projectId } = await ownProject();
        await updateProject(sessionToken, projectId, {
          panelCount: 4,
          showDurations: false,
        });
        await prisma.element.create({
          data: {
            projectId,
            number: 17,
            type: 'text',
            surface: 'jcard_back',
            posXMm: 10,
            posYMm: 10,
            widthMm: 60,
            heightMm: 10,
            rotationDegrees: 0,
            stackRank: 17,
            content: 'Pour Théo',
          },
        });

        const response = await startFromTemplate(sessionToken, projectId, {
          template: 'white',
        });

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          colors: {
            primary: '#F9F9F6',
            secondary: '#1A1C1B',
            accent: '#B81211',
          },
          typeSet: 'white',
          panelCount: 4,
          showDurations: false,
        });
        // les éléments des étiquettes restent ; ceux de départ de la J-card prennent les numéros
        // suivants, sous le volet intérieur de 63,41 mm ; le texte n'est plus là
        expect(await savedOrdinates(projectId)).toEqual([
          ...STICKER_ORDINATES_AT_CREATION,
          ...JCARD_ORDINATES_AT_CREATION.map(
            (ordinate) => Math.round((ordinate + 63.4125) * 100) / 100,
          ),
        ]);
        expect(await stickerBackgrounds(projectId)).toEqual([
          '#F9F9F6',
          '#F9F9F6',
        ]);
        expect(response.get('ETag')).toBe(await currentVersion(projectId));
      });

      it('refuse un modèle inconnu ou absent, sans rien changer', async () => {
        const { sessionToken, projectId } = await ownProject();
        const invalidBodies = [
          { template: 'pastel' },
          { template: 'White' },
          { template: null },
          {},
          { template: 'white', keepElements: true },
        ];

        for (const body of invalidBodies) {
          const response = await startFromTemplate(
            sessionToken,
            projectId,
            body,
          );
          expect(response.status, JSON.stringify(body)).toBe(400);
        }
        expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
        expect(await savedOrdinates(projectId)).toEqual(ORDINATES_AT_CREATION);
      });

      it("refuse de faire repartir le projet d'un autre utilisateur, sans rien changer", async () => {
        const { projectId } = await ownProject();
        const other = await connectedUser(OTHER_EMAIL);

        const response = await startFromTemplate(
          other.sessionToken,
          projectId,
          { template: 'vermilion' },
        );

        expect(response.status).toBe(403);
        expect(await savedSettings(projectId)).toEqual(SETTINGS_AT_CREATION);
      });

      it('refuse un départ parti d’une version dépassée, sans rien changer', async () => {
        const { sessionToken, projectId } = await ownProject();
        const readVersion = await currentVersion(projectId);
        await updateProject(sessionToken, projectId, { showDurations: false });

        const response = await startFromTemplate(
          sessionToken,
          projectId,
          { template: 'vermilion' },
          readVersion,
        );

        expect(response.status).toBe(412);
        expect(await savedSettings(projectId)).toMatchObject({
          typeSet: 'dark',
          primaryColor: '#1A1C1B',
        });
      });
    });
  });
});
