import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import sharp from 'sharp';
import request from 'supertest';
import { App } from 'supertest/types.js';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  createConfirmedAccount,
  FRONTEND_ORIGIN,
  openSession,
} from './factories.js';

const OWNER_EMAIL = 'marie.dubois@example.com';
const OTHER_EMAIL = 'sam.carter@example.com';
// l'adresse du stockage de vitest.config.e2e.ts
const STORAGE_URL = 'https://stockage-de-test.supabase.co/storage/v1';
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const VISUAL_ID = '2f1c9a3e-5b7d-4e2a-9c1b-0d3e5f7a9b1c';

// Les choix de mise en page de l'étape 5 : les quatre pièces, un exemplaire chacune, sur carton et
// vinyle, en deux couches.
const LAYOUT = {
  pieces: [
    { piece: 'jcard_front', copies: 1 },
    { piece: 'jcard_back', copies: 1 },
    { piece: 'label_a', copies: 1 },
    { piece: 'label_b', copies: 1 },
  ],
  jcardSupport: 'cardstock',
  stickerSupport: 'vinyl',
  shareSheets: false,
  verso: 'layers',
};

// Tous les choix d'un export : la mise en page, tous les repères, en français.
const ALL_PIECES = {
  ...LAYOUT,
  cutMarks: true,
  foldMarks: true,
  controlMark: true,
  language: 'fr',
};

// La réponse d'un export, telle que les tests la lisent.
type ExportRead = {
  number: number;
  date: string;
  url: string;
  fileName: string;
};

// Test d'intégration de l'export en PDF (US-10) : la vraie application et la vraie base de test.
// Seul le stockage de Supabase, service externe, est remplacé par une doublure en mémoire, qui
// répond comme son API.
describe('L’export d’un projet en PDF', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let ownerId: number;
  let sessionToken: string;
  let projectId: number;
  // les fichiers du stockage, par référence (« exports/7/….pdf »)
  let storedFiles: Map<string, Buffer>;
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(async () => {
    storedFiles = new Map();
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, init) => {
        // le service appelle fetch avec une adresse en texte
        const path = (input as string).slice(STORAGE_URL.length);
        if (path.startsWith('/object/sign/')) {
          return Response.json({ signedURL: `${path}?token=jeton` });
        }
        if (path.startsWith('/object/authenticated/')) {
          const file = storedFiles.get(
            path.slice('/object/authenticated/'.length),
          );
          return file === undefined
            ? new Response(null, { status: 400 })
            : new Response(new Uint8Array(file));
        }
        if (path.startsWith('/object/') && init?.method === 'POST') {
          const file = path.slice('/object/'.length);
          storedFiles.set(
            file,
            Buffer.from(await new Response(init.body).arrayBuffer()),
          );
          return Response.json({ Key: file });
        }
        return new Response(null, { status: 404 });
      });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // chaque test part d'une base sans compte, puis d'un utilisateur connecté et de son projet
    await prisma.user.deleteMany();
    ownerId = await createConfirmedAccount(prisma, OWNER_EMAIL);
    sessionToken = await openSession(prisma, ownerId);
    projectId = await createProject();
  });

  afterEach(async () => {
    await app.close();
    fetchSpy.mockRestore();
  });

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

  // Un export, comme le demande le front : avec la session, l'origine du front et la version du
  // projet (If-Match). Sans version donnée, la dernière ; null : aucune.
  async function exportPdf(
    body: object,
    options: {
      token?: string;
      version?: string | null;
      project?: number;
    } = {},
  ): Promise<request.Response> {
    const call = request(app.getHttpServer())
      .post(`/projects/${options.project ?? projectId}/exports`)
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${options.token ?? sessionToken}`);
    const version =
      options.version === undefined ? await currentVersion() : options.version;
    if (version !== null) {
      call.set('If-Match', version);
    }
    return await call.send(body);
  }

  // Les exports du projet, tels que la base les garde : « numéro fichier ».
  async function savedExports(): Promise<string[]> {
    const exports = await prisma.export.findMany({
      where: { projectId },
      select: { number: true, pdfFile: true },
      orderBy: { number: 'asc' },
    });
    return exports.map((each) => `${each.number} ${each.pdfFile}`);
  }

  describe('Un export', () => {
    it('compose le PDF des pièces choisies, le range dans le dossier de son propriétaire, et rend son lien', async () => {
      const response = await exportPdf(ALL_PIECES);

      expect(response.status).toBe(201);
      const { number, url, fileName } = response.body as ExportRead;
      expect(number).toBe(1);
      expect(fileName).toBe('nuit-blanche_c60.pdf');
      const [file] = [...storedFiles.keys()];
      expect(file).toMatch(new RegExp(`^exports/${ownerId}/${UUID}\\.pdf$`));
      expect(storedFiles.get(file)?.subarray(0, 5).toString()).toBe('%PDF-');
      // un lien signé, qui nomme le fichier téléchargé
      expect(url).toBe(
        `${STORAGE_URL}/object/sign/${file}?token=jeton&download=nuit-blanche_c60.pdf`,
      );
      expect(await savedExports()).toEqual([`1 ${file}`]);
    });

    it('fait passer le projet à « Prêt » dans « Mes projets »', async () => {
      await exportPdf(ALL_PIECES);

      const response = await request(app.getHttpServer())
        .get('/projects')
        .set('Cookie', `session=${sessionToken}`);

      expect(response.body).toMatchObject({
        projects: [{ title: 'Nuit blanche', isReady: true }],
        counts: { all: 1, draft: 0, ready: 1 },
      });
    });

    it('numérote les exports d’un projet à la suite, sans changer sa version', async () => {
      const version = await currentVersion();

      const first = await exportPdf(ALL_PIECES, { version });
      const second = await exportPdf(
        { ...ALL_PIECES, pieces: [{ piece: 'label_a', copies: 1 }] },
        { version },
      );

      expect([first.status, second.status]).toEqual([201, 201]);
      expect((second.body as ExportRead).number).toBe(2);
      expect(await currentVersion()).toBe(version);
    });

    it('imprime les visuels déposés des pièces choisies, lus dans le stockage', async () => {
      // un visuel de l'utilisatrice, posé sur la façade
      const visualFile = `visuals/${ownerId}/${VISUAL_ID}-600x400.webp`;
      storedFiles.set(
        visualFile,
        await sharp({
          create: {
            width: 600,
            height: 400,
            channels: 3,
            background: '#B81211',
          },
        })
          .webp()
          .toBuffer(),
      );
      await prisma.element.create({
        data: {
          projectId,
          number: 17,
          type: 'image',
          surface: 'jcard_front',
          posXMm: 0,
          posYMm: 0,
          widthMm: 101.5,
          heightMm: 65,
          rotationDegrees: 0,
          stackRank: 17,
          visualFile,
          darkened: false,
        },
      });

      const response = await exportPdf({
        ...ALL_PIECES,
        pieces: [{ piece: 'jcard_front', copies: 1 }],
      });

      expect(response.status).toBe(201);
      const pdf = [...storedFiles.entries()].find(([file]) =>
        file.startsWith('exports/'),
      )?.[1];
      // l'image est dans le PDF, en JPEG (DCTDecode, son filtre dans la norme PDF)
      expect(pdf?.toString('latin1')).toContain('/Subtype /Image');
      expect(pdf?.toString('latin1')).toContain('/Filter /DCTDecode');
    });

    it('ne lit pas les visuels des pièces qui ne sont pas exportées', async () => {
      const visualFile = `visuals/${ownerId}/${VISUAL_ID}-600x400.webp`;
      await prisma.element.create({
        data: {
          projectId,
          number: 17,
          type: 'image',
          surface: 'jcard_front',
          posXMm: 0,
          posYMm: 0,
          widthMm: 101.5,
          heightMm: 65,
          rotationDegrees: 0,
          stackRank: 17,
          visualFile,
          darkened: false,
        },
      });

      const response = await exportPdf({
        ...ALL_PIECES,
        pieces: [{ piece: 'label_a', copies: 1 }],
      });

      expect(response.status).toBe(201);
      const readings = fetchSpy.mock.calls.filter(([input]) =>
        (input as string).includes('/object/authenticated/'),
      );
      expect(readings).toEqual([]);
    });
  });

  describe('La mise en page', () => {
    // La mise en page de ces choix, comme la demande l'étape 5.
    function layoutOf(
      body: object,
      token = sessionToken,
    ): Promise<request.Response> {
      return request(app.getHttpServer())
        .post(`/projects/${projectId}/exports/layout`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('Cookie', `session=${token}`)
        .send(body);
    }

    it('se calcule sans rien enregistrer ni ranger, à chaque demande', async () => {
      const responses = [];
      // au-delà de la limite des exports : un calcul ne compose pas de PDF
      for (let attempt = 0; attempt < 6; attempt++) {
        responses.push(await layoutOf({ ...LAYOUT, verso: 'flip' }));
      }

      expect(responses.map((response) => response.status)).toEqual([
        200, 200, 200, 200, 200, 200,
      ]);
      // la J-card recto verso sur une feuille de carton retournée, les étiquettes sur du vinyle
      expect(responses[0].body).toMatchObject({
        sheets: [
          {
            support: 'cardstock',
            front: [{ piece: 'jcard_front' }],
            back: [{ piece: 'jcard_back' }],
          },
          { support: 'vinyl', front: [{}, {}], back: [] },
        ],
        passCount: 3,
        misalignmentRisk: true,
      });
      expect(storedFiles.size).toBe(0);
      expect(await savedExports()).toEqual([]);
    });

    it('refuse des pièces absentes, vides, inconnues, en double, ou un nombre d’exemplaires hors de 1 à 12', async () => {
      const invalidBodies = [
        { ...LAYOUT, pieces: undefined },
        { ...LAYOUT, pieces: [] },
        { ...LAYOUT, pieces: [{ piece: 'pochette', copies: 1 }] },
        {
          ...ALL_PIECES,
          pieces: [
            { piece: 'label_a', copies: 1 },
            { piece: 'label_a', copies: 2 },
          ],
        },
        { ...LAYOUT, pieces: [{ piece: 'label_a', copies: 0 }] },
        { ...LAYOUT, pieces: [{ piece: 'label_a', copies: 13 }] },
        { ...LAYOUT, pieces: [{ piece: 'label_a', copies: 1.5 }] },
      ];

      for (const body of invalidBodies) {
        const response = await layoutOf(body);
        expect(response.status, JSON.stringify(body)).toBe(400);
      }
    });

    it('refuse un support ou une manière d’obtenir le verso que l’API ne connaît pas', async () => {
      const invalidBodies = [
        { ...LAYOUT, jcardSupport: 'vinyl' },
        { ...LAYOUT, stickerSupport: 'cardstock' },
        { ...LAYOUT, verso: 'glue' },
        { ...LAYOUT, format: 'A3' },
      ];

      for (const body of invalidBodies) {
        const response = await layoutOf(body);
        expect(response.status, JSON.stringify(body)).toBe(400);
      }
    });

    it('répond 401 sans session, 403 au projet d’un autre', async () => {
      const otherToken = await openSession(
        prisma,
        await createConfirmedAccount(prisma, OTHER_EMAIL),
      );

      const withoutSession = await request(app.getHttpServer())
        .post(`/projects/${projectId}/exports/layout`)
        .set('Origin', FRONTEND_ORIGIN)
        .send(LAYOUT);
      const other = await layoutOf(LAYOUT, otherToken);

      expect(withoutSession.status).toBe(401);
      expect(other.status).toBe(403);
    });
  });

  describe('Les refus', () => {
    it('refuse un export aux pièces invalides, sans rien ranger ni enregistrer', async () => {
      const invalidBodies = [
        { ...ALL_PIECES, pieces: [] },
        { ...ALL_PIECES, pieces: [{ piece: 'label_a', copies: 0 }] },
      ];

      for (const body of invalidBodies) {
        const response = await exportPdf(body);
        expect(response.status, JSON.stringify(body)).toBe(400);
      }
      expect(storedFiles.size).toBe(0);
      expect(await savedExports()).toEqual([]);
    });

    it('refuse un repère ou une langue que l’API ne connaît pas', async () => {
      const invalidBodies = [
        { ...ALL_PIECES, cutMarks: 'oui' },
        { ...ALL_PIECES, controlMark: undefined },
        { ...ALL_PIECES, language: 'de' },
      ];

      for (const body of invalidBodies) {
        const response = await exportPdf(body);
        expect(response.status, JSON.stringify(body)).toBe(400);
      }
      expect(await savedExports()).toEqual([]);
    });

    it('répond 401 sans session, 404 à un projet inconnu, 403 au projet d’un autre', async () => {
      const otherToken = await openSession(
        prisma,
        await createConfirmedAccount(prisma, OTHER_EMAIL),
      );

      const withoutSession = await request(app.getHttpServer())
        .post(`/projects/${projectId}/exports`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('If-Match', await currentVersion())
        .send(ALL_PIECES);
      const unknown = await exportPdf(ALL_PIECES, {
        project: projectId + 1000,
      });
      const other = await exportPdf(ALL_PIECES, { token: otherToken });

      expect(withoutSession.status).toBe(401);
      expect(unknown.status).toBe(404);
      expect(other.status).toBe(403);
      expect(await savedExports()).toEqual([]);
    });

    it('refuse un export parti d’une version dépassée (412), ou sans version (428)', async () => {
      const readVersion = await currentVersion();
      // un autre appareil enregistre entre-temps
      await request(app.getHttpServer())
        .patch(`/projects/${projectId}`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('Cookie', `session=${sessionToken}`)
        .set('If-Match', readVersion)
        .send({ showDurations: false });

      const outdated = await exportPdf(ALL_PIECES, { version: readVersion });
      const withoutVersion = await exportPdf(ALL_PIECES, { version: null });

      expect(outdated.status).toBe(412);
      expect(withoutVersion.status).toBe(428);
      expect(await savedExports()).toEqual([]);
    });

    it('limite les essais : la sixième demande de la minute reçoit 429', async () => {
      const statuses: number[] = [];
      for (let attempt = 0; attempt < 6; attempt++) {
        statuses.push(
          (
            await exportPdf({
              ...ALL_PIECES,
              pieces: [{ piece: 'label_b', copies: 1 }],
            })
          ).status,
        );
      }

      expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
    });
  });
});
