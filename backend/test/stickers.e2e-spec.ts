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

// Les deux étiquettes d'un nouveau projet, telles que la base les garde.
const STICKERS_AT_CREATION = ['A #1A1C1B round', 'B #1A1C1B round'];

// La réponse d'une écriture, telle que les tests la lisent.
type ProjectRead = {
  stickers: { side: string; backgroundColor: string; windowShape: string }[];
  elements: { number: number; leavesSafeArea: boolean }[];
};

// Test d'intégration des étiquettes d'un projet (US-09) : la vraie application et la vraie base de
// test. Un nouveau projet a deux étiquettes, A et B, au fond de la J-card et à fenêtre arrondie.
describe('Les étiquettes d’un projet', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sessionToken: string;
  let projectId: number;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // chaque test part d'une base sans compte, puis d'un utilisateur connecté et de son projet
    await prisma.user.deleteMany();
    sessionToken = await connectedUser(OWNER_EMAIL);
    projectId = await createProject();
  });

  afterEach(async () => {
    await app.close();
  });

  async function connectedUser(email: string): Promise<string> {
    const userId = await createConfirmedAccount(prisma, email);
    return openSession(prisma, userId);
  }

  async function createProject(): Promise<number> {
    await request(app.getHttpServer())
      .post('/projects')
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${sessionToken}`)
      .send({ title: 'Nuit blanche', formatCode: 'C60' });
    const project = await prisma.project.findFirstOrThrow({
      where: { title: 'Nuit blanche' },
      select: { id: true },
    });
    return project.id;
  }

  // La version du projet que garde la base, écrite comme dans l'en-tête ETag.
  async function currentVersion(): Promise<string> {
    const project = await prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      select: { modificationDate: true },
    });
    return `"${project.modificationDate.getTime()}"`;
  }

  // Un changement d'étiquette, comme l'envoie le front : avec la session, l'origine du front et la
  // version du projet (If-Match). Sans version donnée, la dernière ; null : aucune.
  async function updateSticker(
    side: string,
    body: object,
    options: {
      token?: string;
      version?: string | null;
      project?: number;
    } = {},
  ): Promise<request.Response> {
    const call = request(app.getHttpServer())
      .patch(`/projects/${options.project ?? projectId}/stickers/${side}`)
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${options.token ?? sessionToken}`);
    const version =
      options.version === undefined ? await currentVersion() : options.version;
    if (version !== null) {
      call.set('If-Match', version);
    }
    return await call.send(body);
  }

  // Les étiquettes telles que la base les garde : « face couleur fenêtre ».
  async function savedStickers(): Promise<string[]> {
    const stickers = await prisma.sticker.findMany({
      where: { projectId },
      select: { side: true, backgroundColor: true, windowShape: true },
      orderBy: { side: 'asc' },
    });
    return stickers.map(
      (sticker) =>
        `${sticker.side} ${sticker.backgroundColor} ${sticker.windowShape}`,
    );
  }

  describe('Le changement d’une étiquette', () => {
    it('change la fenêtre et la couleur de fond d’une étiquette, sans toucher à l’autre', async () => {
      const response = await updateSticker('B', {
        windowShape: 'square',
        backgroundColor: '#FFED00',
      });

      expect(response.status).toBe(200);
      expect((response.body as ProjectRead).stickers).toEqual([
        { side: 'A', backgroundColor: '#1A1C1B', windowShape: 'round' },
        { side: 'B', backgroundColor: '#FFED00', windowShape: 'square' },
      ]);
      expect(await savedStickers()).toEqual([
        'A #1A1C1B round',
        'B #FFED00 square',
      ]);
      expect(response.get('ETag')).toBe(await currentVersion());
    });

    it('garde ce qui n’est pas envoyé', async () => {
      await updateSticker('A', { windowShape: 'square' });

      const response = await updateSticker('A', { backgroundColor: '#B81211' });

      expect(response.status).toBe(200);
      expect(await savedStickers()).toEqual([
        'A #B81211 square',
        'B #1A1C1B round',
      ]);
    });

    it('signale les éléments que la fenêtre rectangulaire, plus courte, rapproche du bas', async () => {
      const response = await updateSticker('A', { windowShape: 'square' });

      // sur l'étiquette A, les mentions (11) et la durée (12) ; le titre (10) reste loin des bords
      const { elements } = response.body as ProjectRead;
      const flagged = elements
        .filter((element) => element.leavesSafeArea)
        .map((element) => element.number);
      expect(flagged).toEqual([11, 12]);
    });
  });

  describe('Les refus', () => {
    it('refuse une fenêtre ou une couleur que la base n’accepte pas, sans rien changer', async () => {
      const invalidBodies = [
        { windowShape: 'oval' },
        { windowShape: 'Round' },
        { windowShape: null },
        { backgroundColor: '#ffed00' },
        { backgroundColor: 'jaune' },
        { backgroundColor: null },
        { roundedCorners: true },
      ];

      for (const body of invalidBodies) {
        const response = await updateSticker('A', body);
        expect(response.status, JSON.stringify(body)).toBe(400);
      }
      expect(await savedStickers()).toEqual(STICKERS_AT_CREATION);
    });

    it('répond 404 à une face inconnue ou à un projet inconnu', async () => {
      expect((await updateSticker('C', { windowShape: 'square' })).status).toBe(
        404,
      );
      expect((await updateSticker('a', { windowShape: 'square' })).status).toBe(
        404,
      );
      const unknownProject = await updateSticker(
        'A',
        { windowShape: 'square' },
        { project: projectId + 1000 },
      );
      expect(unknownProject.status).toBe(404);
      expect(await savedStickers()).toEqual(STICKERS_AT_CREATION);
    });

    it('répond 401 sans session', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/projects/${projectId}/stickers/A`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('If-Match', await currentVersion())
        .send({ windowShape: 'square' });

      expect(response.status).toBe(401);
    });

    it('refuse de changer l’étiquette du projet d’un autre utilisateur, sans rien changer', async () => {
      const otherToken = await connectedUser(OTHER_EMAIL);

      const response = await updateSticker(
        'A',
        { windowShape: 'square' },
        { token: otherToken },
      );

      expect(response.status).toBe(403);
      expect(await savedStickers()).toEqual(STICKERS_AT_CREATION);
    });
  });

  describe('Les conflits entre deux appareils', () => {
    it('refuse une écriture partie d’une version dépassée, sans rien changer', async () => {
      const versionReadByThisDevice = await currentVersion();
      // un autre appareil enregistre entre-temps
      await updateSticker('B', { backgroundColor: '#B81211' });

      const response = await updateSticker(
        'A',
        { windowShape: 'square' },
        { version: versionReadByThisDevice },
      );

      expect(response.status).toBe(412);
      expect(await savedStickers()).toEqual([
        'A #1A1C1B round',
        'B #B81211 round',
      ]);
    });

    it('ne laisse passer qu’une de deux écritures simultanées parties de la même version', async () => {
      const version = await currentVersion();

      const [first, second] = await Promise.all([
        updateSticker('A', { windowShape: 'square' }, { version }),
        updateSticker('B', { backgroundColor: '#B81211' }, { version }),
      ]);

      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 412]);
    });

    it('exige la version du projet', async () => {
      const response = await updateSticker(
        'A',
        { windowShape: 'square' },
        { version: null },
      );

      expect(response.status).toBe(428);
      expect(await savedStickers()).toEqual(STICKERS_AT_CREATION);
    });
  });
});
