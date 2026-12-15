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

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: projectId,
        title: 'Nuit blanche',
        format: { code: 'C60', sideCapacitySeconds: 1800 },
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
});
