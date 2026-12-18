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

// Test d'intégration des éléments d'un projet (US-06) : la vraie application et la vraie base
// de test. Un nouveau projet a seize éléments de départ, numérotés et empilés de 1 à 16 : huit sur
// la J-card, puis quatre sur chaque étiquette.
describe('Les éléments d’un projet', () => {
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

  // Une écriture sur un élément, comme l'envoie le front : avec la session, l'origine du front et
  // la version du projet (If-Match). Sans version donnée, la dernière ; null : aucune.
  async function write(
    method: 'patch' | 'delete',
    elementNumber: number,
    body?: object,
    options: { token?: string; version?: string | null } = {},
  ): Promise<request.Response> {
    const call = request(app.getHttpServer())
      [method](`/projects/${projectId}/elements/${elementNumber}`)
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${options.token ?? sessionToken}`);
    const version =
      options.version === undefined ? await currentVersion() : options.version;
    if (version !== null) {
      call.set('If-Match', version);
    }
    if (body === undefined) {
      return await call;
    }
    return await call.send(body);
  }

  // Les éléments tels que la base les garde, du fond vers le dessus : « rang:numéro ».
  async function savedStack(): Promise<string[]> {
    const elements = await prisma.element.findMany({
      where: { projectId },
      select: { number: true, stackRank: true },
      orderBy: { stackRank: 'asc' },
    });
    return elements.map((element) => `${element.stackRank}:${element.number}`);
  }

  // Le cadre et la rotation d'un élément, en nombres.
  async function savedFrame(elementNumber: number) {
    const element = await prisma.element.findFirstOrThrow({
      where: { projectId, number: elementNumber },
      select: {
        posXMm: true,
        posYMm: true,
        widthMm: true,
        heightMm: true,
        rotationDegrees: true,
      },
    });
    return {
      posXMm: element.posXMm.toNumber(),
      posYMm: element.posYMm.toNumber(),
      widthMm: element.widthMm.toNumber(),
      heightMm: element.heightMm.toNumber(),
      rotationDegrees: element.rotationDegrees.toNumber(),
    };
  }

  // Le titre de la façade, troisième élément du modèle Sombre, au-dessus de l'image de couverture
  // et de la barre, tel qu'il est posé.
  const FRONT_TITLE = 3;
  const TITLE_FRAME = {
    posXMm: 5.9,
    posYMm: 30,
    widthMm: 89.6,
    heightMm: 9,
    rotationDegrees: 0,
  };
  // La pile attendue, du fond vers le dessus : « rang:numéro » pour ces numéros, dans cet ordre.
  function stackOf(numbers: number[]): string[] {
    return numbers.map((number, index) => `${index + 1}:${number}`);
  }
  // les seize éléments de départ : huit sur la J-card, puis quatre sur chaque étiquette
  const STACK_AT_CREATION = stackOf(
    Array.from({ length: 16 }, (_, index) => index + 1),
  );
  // un nouvel élément prend le numéro qui suit les seize éléments de départ
  const NEW_NUMBER = 17;

  describe('Le cadre d’un élément', () => {
    it('déplace, redimensionne et fait pivoter un élément', async () => {
      const response = await write('patch', FRONT_TITLE, {
        posXMm: 10,
        posYMm: 20.5,
        widthMm: 50,
        heightMm: 12.25,
        rotationDegrees: 90,
      });

      expect(response.status).toBe(200);
      expect(await savedFrame(FRONT_TITLE)).toEqual({
        posXMm: 10,
        posYMm: 20.5,
        widthMm: 50,
        heightMm: 12.25,
        rotationDegrees: 90,
      });
    });

    it('ne change que les cotes envoyées', async () => {
      await write('patch', FRONT_TITLE, { rotationDegrees: 270 });

      expect(await savedFrame(FRONT_TITLE)).toEqual({
        ...TITLE_FRAME,
        rotationDegrees: 270,
      });
    });

    it('rend le projet à jour, avec sa nouvelle version', async () => {
      const response = await write('patch', FRONT_TITLE, { posXMm: 10 });

      const project = response.body as {
        elements: { number: number; posXMm: number }[];
      };
      expect(project.elements).toContainEqual(
        expect.objectContaining({ number: FRONT_TITLE, posXMm: 10 }) as unknown,
      );
      expect(response.get('ETag')).toBe(await currentVersion());
    });

    it('refuse une position négative, une taille nulle, une rotation hors de 0 à 360°, plus de deux décimales et un champ inconnu, sans rien changer', async () => {
      const invalidChanges = [
        { posXMm: -1 },
        { posYMm: null },
        { widthMm: 0 },
        { heightMm: 'grand' },
        { rotationDegrees: 360 },
        { rotationDegrees: -90 },
        { posXMm: 10.125 },
        { posXMm: 10000 },
        { stackRank: 0 },
        { stackRank: 1.5 },
        { surface: 'label_a' },
      ];

      for (const changes of invalidChanges) {
        const response = await write('patch', FRONT_TITLE, changes);
        expect(response.status, JSON.stringify(changes)).toBe(400);
      }
      expect(await savedFrame(FRONT_TITLE)).toEqual(TITLE_FRAME);
      expect(await savedStack()).toEqual(STACK_AT_CREATION);
    });
  });

  describe('La pile des éléments', () => {
    it('passe un élément tout devant : les autres descendent d’un rang', async () => {
      const response = await write('patch', FRONT_TITLE, { stackRank: 16 });

      expect(response.status).toBe(200);
      expect(await savedStack()).toEqual(
        stackOf([1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 3]),
      );
    });

    it('passe un élément tout au fond : les autres montent d’un rang', async () => {
      await write('patch', 8, { stackRank: 1 });

      expect(await savedStack()).toEqual(
        stackOf([8, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16]),
      );
    });

    it('supprime un élément : les suivants descendent d’un rang, sans trou', async () => {
      const response = await write('delete', 2);

      expect(response.status).toBe(200);
      expect(await savedStack()).toEqual(
        stackOf([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]),
      );
    });
  });

  describe('L’ajout d’un élément', () => {
    // Le cadre d'un nouvel élément : au milieu de la façade, 60 × 10 mm.
    const NEW_FRAME = {
      posXMm: 20.75,
      posYMm: 27.5,
      widthMm: 60,
      heightMm: 10,
      rotationDegrees: 0,
    };

    function addElement(body: object): Promise<request.Response> {
      return currentVersion().then((version) =>
        request(app.getHttpServer())
          .post(`/projects/${projectId}/elements`)
          .set('Origin', FRONTEND_ORIGIN)
          .set('Cookie', `session=${sessionToken}`)
          .set('If-Match', version)
          .send(body),
      );
    }

    // Le nouvel élément, tel que la base le garde.
    function savedNewElement() {
      return prisma.element.findFirstOrThrow({
        where: { projectId, number: NEW_NUMBER },
        select: {
          type: true,
          surface: true,
          displayedData: true,
          content: true,
          stackRank: true,
        },
      });
    }

    it('pose un texte au-dessus des autres (201)', async () => {
      const response = await addElement({
        surface: 'jcard_front',
        type: 'text',
        content: 'Pour Théo',
        ...NEW_FRAME,
      });

      expect(response.status).toBe(201);
      expect(await savedNewElement()).toEqual({
        type: 'text',
        surface: 'jcard_front',
        displayedData: null,
        content: 'Pour Théo',
        stackRank: NEW_NUMBER,
      });
      expect(response.get('ETag')).toBe(await currentVersion());
    });

    it('pose un bloc lié dont la donnée est déjà affichée', async () => {
      const response = await addElement({
        surface: 'jcard_back',
        type: 'linked_block',
        displayedData: 'title',
        ...NEW_FRAME,
      });

      expect(response.status).toBe(201);
      expect(await savedNewElement()).toEqual({
        type: 'linked_block',
        surface: 'jcard_back',
        displayedData: 'title',
        content: null,
        stackRank: NEW_NUMBER,
      });
    });

    it('change le contenu d’un texte, et refuse celui d’un bloc lié', async () => {
      await addElement({
        surface: 'jcard_front',
        type: 'text',
        content: 'Pour Théo',
        ...NEW_FRAME,
      });

      const textChange = await write('patch', NEW_NUMBER, {
        content: 'Pour Léa',
      });
      const blockChange = await write('patch', FRONT_TITLE, {
        content: 'Pour Léa',
      });

      expect(textChange.status).toBe(200);
      expect((await savedNewElement()).content).toBe('Pour Léa');
      expect(blockChange.status).toBe(400);
    });

    it('refuse une nature, une donnée, un texte, une pièce ou un cadre invalides, sans rien poser', async () => {
      const invalidElements = [
        { surface: 'jcard_front', type: 'image', ...NEW_FRAME },
        { surface: 'jcard_front', type: 'text', ...NEW_FRAME },
        { surface: 'jcard_front', type: 'text', content: '   ', ...NEW_FRAME },
        {
          surface: 'jcard_front',
          type: 'text',
          content: 'T'.repeat(501),
          ...NEW_FRAME,
        },
        { surface: 'jcard_front', type: 'linked_block', ...NEW_FRAME },
        {
          surface: 'jcard_front',
          type: 'linked_block',
          displayedData: 'artist',
          ...NEW_FRAME,
        },
        {
          surface: 'pochette',
          type: 'text',
          content: 'Pour Théo',
          ...NEW_FRAME,
        },
        {
          surface: 'jcard_front',
          type: 'text',
          content: 'Pour Théo',
          ...NEW_FRAME,
          widthMm: 0,
        },
        { surface: 'jcard_front', type: 'text', content: 'Pour Théo' },
      ];

      for (const element of invalidElements) {
        const response = await addElement(element);
        expect(response.status, JSON.stringify(element)).toBe(400);
      }
      expect(await savedStack()).toEqual(STACK_AT_CREATION);
    });
  });

  describe('Les images', () => {
    // Le cadre d'une étoile de la bibliothèque, au milieu de la façade.
    const STAR_FRAME = {
      posXMm: 40.75,
      posYMm: 22.99,
      widthMm: 20,
      heightMm: 19.02,
      rotationDegrees: 0,
    };

    function addImage(visualFile?: string): Promise<request.Response> {
      return currentVersion().then((version) =>
        request(app.getHttpServer())
          .post(`/projects/${projectId}/elements`)
          .set('Origin', FRONTEND_ORIGIN)
          .set('Cookie', `session=${sessionToken}`)
          .set('If-Match', version)
          .send({
            surface: 'jcard_front',
            type: 'image',
            visualFile,
            ...STAR_FRAME,
          }),
      );
    }

    // Le nouvel élément, l'image posée, tel que la base le garde.
    function savedImage() {
      return prisma.element.findFirstOrThrow({
        where: { projectId, number: NEW_NUMBER },
        select: {
          type: true,
          visualFile: true,
          darkened: true,
          stackRank: true,
        },
      });
    }

    it('pose une image de la bibliothèque, claire, au-dessus des autres (201)', async () => {
      const response = await addImage('library/star');

      expect(response.status).toBe(201);
      expect(await savedImage()).toEqual({
        type: 'image',
        visualFile: 'library/star',
        darkened: false,
        stackRank: NEW_NUMBER,
      });
      expect(response.body).toMatchObject({
        elements: expect.arrayContaining([
          expect.objectContaining({
            number: NEW_NUMBER,
            type: 'image',
            visualFile: 'library/star',
            darkened: false,
          }),
        ]) as unknown,
      });
    });

    it('refuse un visuel inconnu, hors de la bibliothèque ou absent, sans rien poser', async () => {
      for (const visualFile of [
        'library/moon',
        'library/../star',
        'star',
        '',
        undefined,
      ]) {
        const response = await addImage(visualFile);
        expect(response.status, String(visualFile)).toBe(400);
      }
      expect(await savedStack()).toEqual(STACK_AT_CREATION);
    });

    it('assombrit une image, et refuse d’assombrir un bloc lié', async () => {
      await addImage('library/grain');

      const imageChange = await write('patch', NEW_NUMBER, { darkened: true });
      const blockChange = await write('patch', FRONT_TITLE, { darkened: true });

      expect(imageChange.status).toBe(200);
      expect((await savedImage()).darkened).toBe(true);
      // la réponse relit l'image en base, assombrie
      expect(imageChange.body).toMatchObject({
        elements: expect.arrayContaining([
          expect.objectContaining({ number: NEW_NUMBER, darkened: true }),
        ]) as unknown,
      });
      expect(blockChange.status).toBe(400);
    });

    it('refuse un assombrissement qui n’est ni oui ni non', async () => {
      await addImage('library/grain');

      for (const darkened of [null, 'oui', 1]) {
        const response = await write('patch', NEW_NUMBER, { darkened });
        expect(response.status, String(darkened)).toBe(400);
      }
      expect((await savedImage()).darkened).toBe(false);
    });
  });

  describe('Les refus', () => {
    it('répond 404 à un élément inconnu ou à un rang hors de la pile', async () => {
      expect((await write('patch', 99, { posXMm: 10 })).status).toBe(404);
      expect((await write('delete', 99)).status).toBe(404);
      expect((await write('patch', 1, { stackRank: 17 })).status).toBe(404);
      expect(await savedStack()).toEqual(STACK_AT_CREATION);
    });

    it("refuse de toucher aux éléments du projet d'un autre utilisateur", async () => {
      const otherToken = await connectedUser(OTHER_EMAIL);

      const response = await write('delete', 1, undefined, {
        token: otherToken,
      });

      expect(response.status).toBe(403);
      expect(await savedStack()).toEqual(STACK_AT_CREATION);
    });

    it('répond 401 sans session', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/projects/${projectId}/elements/1`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('If-Match', await currentVersion());

      expect(response.status).toBe(401);
    });
  });

  describe('Les conflits entre deux appareils', () => {
    it('refuse une écriture partie d’une version dépassée, sans rien changer', async () => {
      const versionReadByThisDevice = await currentVersion();
      // un autre appareil enregistre entre-temps
      await write('patch', 1, { rotationDegrees: 90 });

      const response = await write('delete', 1, undefined, {
        version: versionReadByThisDevice,
      });

      expect(response.status).toBe(412);
      expect(await savedStack()).toEqual(STACK_AT_CREATION);
    });

    it('exige la version du projet', async () => {
      const response = await write('delete', 1, undefined, { version: null });

      expect(response.status).toBe(428);
      expect(await savedStack()).toEqual(STACK_AT_CREATION);
    });

    it('ne laisse passer qu’une de deux écritures simultanées parties de la même version', async () => {
      const version = await currentVersion();

      const [first, second] = await Promise.all([
        write('patch', 1, { stackRank: 6 }, { version }),
        write('patch', 6, { stackRank: 1 }, { version }),
      ]);

      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 412]);
    });
  });
});
