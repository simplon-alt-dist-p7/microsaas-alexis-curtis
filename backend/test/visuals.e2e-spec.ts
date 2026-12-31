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

// Une image générée : un aplat de cette taille, au format demandé.
function picture(
  widthPx: number,
  heightPx: number,
  format: 'png' | 'jpeg',
): Promise<Buffer> {
  return sharp({
    create: {
      width: widthPx,
      height: heightPx,
      channels: 3,
      background: '#B81211',
    },
  })
    .toFormat(format)
    .toBuffer();
}

// Test d'intégration des visuels déposés (US-06) : la vraie application et la vraie base de test.
// Seul le stockage de Supabase, service externe, est remplacé par une doublure en mémoire, qui
// répond comme son API.
describe('Les visuels déposés', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sessionToken: string;
  let ownerId: number;
  let storedFiles: Map<string, Buffer>;
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(async () => {
    storedFiles = new Map();
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, init) => {
        // le service appelle fetch avec une adresse en texte, et un corps JSON en texte
        const path = (input as string).slice(STORAGE_URL.length);
        if (path === '/object/list/visuals') {
          const { prefix } = JSON.parse(init?.body as string) as {
            prefix: string;
          };
          const names = [...storedFiles.keys()]
            .filter((key) => key.startsWith(`${prefix}/`))
            .map((key) => ({ name: key.slice(prefix.length + 1) }));
          return Response.json(names);
        }
        if (path.startsWith('/object/sign/visuals/')) {
          return Response.json({
            signedURL: `${path}?token=jeton`,
          });
        }
        if (path.startsWith('/object/visuals/')) {
          const key = path.slice('/object/visuals/'.length);
          storedFiles.set(
            key,
            Buffer.from(await new Response(init?.body).arrayBuffer()),
          );
          return Response.json({ Key: `visuals/${key}` });
        }
        return new Response(null, { status: 404 });
      });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.deleteMany();
    ownerId = await createConfirmedAccount(prisma, OWNER_EMAIL);
    sessionToken = await openSession(prisma, ownerId);
  });

  afterEach(async () => {
    await app.close();
    fetchSpy.mockRestore();
  });

  function deposit(
    file: Buffer | null,
    token = sessionToken,
  ): Promise<request.Response> {
    const call = request(app.getHttpServer())
      .post('/visuals')
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${token}`);
    return file === null ? call : call.attach('file', file, 'visuel.png');
  }

  it('dépose un PNG : réduit à la définition utile, converti en WebP, rangé dans le dossier de son propriétaire', async () => {
    const response = await deposit(await picture(4000, 2000, 'png'));

    expect(response.status).toBe(201);
    // 4 000 × 2 000 px tenus dans 2 788 × 1 270 : 2 540 × 1 270
    const visualFile = new RegExp(
      `^visuals/${ownerId}/${UUID}-2540x1270\\.webp$`,
    );
    expect(response.body).toMatchObject({
      visualFile: expect.stringMatching(visualFile) as unknown,
      widthPx: 2540,
      heightPx: 1270,
    });
    const { visualFile: saved, url } = response.body as {
      visualFile: string;
      url: string;
    };
    const path = saved.slice('visuals/'.length);
    expect(url).toBe(`${STORAGE_URL}/object/sign/visuals/${path}?token=jeton`);
    // le fichier rangé est un WebP (RIFF…WEBP)
    const stored = storedFiles.get(path);
    expect(stored?.subarray(0, 4).toString()).toBe('RIFF');
    expect(stored?.subarray(8, 12).toString()).toBe('WEBP');
  });

  it('garde la définition d’un JPEG plus petit, sans l’agrandir', async () => {
    const response = await deposit(await picture(600, 400, 'jpeg'));

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ widthPx: 600, heightPx: 400 });
  });

  it('refuse un fichier qui n’est ni JPG ni PNG (415), sans rien ranger', async () => {
    // un vrai GIF, que sharp saurait lire : seuls ses premiers octets le font refuser
    const gif = await sharp({
      create: { width: 60, height: 40, channels: 3, background: '#B81211' },
    })
      .gif()
      .toBuffer();

    const response = await deposit(gif);

    expect(response.status).toBe(415);
    expect(storedFiles.size).toBe(0);
  });

  it('refuse un fichier de plus de 5 Mo (413), sans rien ranger', async () => {
    const tooHeavy = Buffer.alloc(5 * 1024 * 1024 + 1);

    const response = await deposit(tooHeavy);

    expect(response.status).toBe(413);
    expect(storedFiles.size).toBe(0);
  });

  it('refuse un envoi sans fichier (400)', async () => {
    const response = await deposit(null);

    expect(response.status).toBe(400);
  });

  it('liste mes visuels, chacun avec un lien de lecture, et pas ceux des autres', async () => {
    const otherId = await createConfirmedAccount(prisma, OTHER_EMAIL);
    const otherToken = await openSession(prisma, otherId);
    await deposit(await picture(600, 400, 'png'));
    await deposit(await picture(800, 600, 'png'), otherToken);
    // le stockage range parfois un fichier vide pour marquer un dossier : ce n'est pas un visuel
    storedFiles.set(`${ownerId}/.emptyFolderPlaceholder`, Buffer.alloc(0));

    const response = await request(app.getHttpServer())
      .get('/visuals')
      .set('Cookie', `session=${sessionToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      expect.objectContaining({ widthPx: 600, heightPx: 400 }),
    ]);
  });

  it('répond 401 sans session', async () => {
    const response = await request(app.getHttpServer()).get('/visuals');

    expect(response.status).toBe(401);
  });

  describe('Poser un visuel sur la J-card', () => {
    let projectId: number;

    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/projects')
        .set('Origin', FRONTEND_ORIGIN)
        .set('Cookie', `session=${sessionToken}`)
        .send({ title: 'Nuit blanche', formatCode: 'C60' });
      const project = await prisma.project.findFirstOrThrow({
        select: { id: true },
      });
      projectId = project.id;
    });

    async function addImage(visualFile: string): Promise<request.Response> {
      const project = await prisma.project.findUniqueOrThrow({
        where: { id: projectId },
        select: { modificationDate: true },
      });
      return request(app.getHttpServer())
        .post(`/projects/${projectId}/elements`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('Cookie', `session=${sessionToken}`)
        .set('If-Match', `"${project.modificationDate.getTime()}"`)
        .send({
          surface: 'jcard_front',
          type: 'image',
          visualFile,
          posXMm: 0,
          posYMm: 0,
          widthMm: 101.5,
          heightMm: 65,
          rotationDegrees: 0,
        });
    }

    it('pose un de mes visuels, et signale qu’il s’imprimerait sous 300 dpi', async () => {
      const { visualFile } = (await deposit(await picture(600, 400, 'png')))
        .body as { visualFile: string };

      const response = await addImage(visualFile);

      // 600 px sur 101,5 mm : 150 dpi
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        elements: expect.arrayContaining([
          expect.objectContaining({ visualFile, lowResolution: true }),
        ]) as unknown,
      });
    });

    it('refuse le visuel d’un autre utilisateur, sans rien poser', async () => {
      const otherId = await createConfirmedAccount(prisma, OTHER_EMAIL);
      const otherToken = await openSession(prisma, otherId);
      const { visualFile } = (
        await deposit(await picture(600, 400, 'png'), otherToken)
      ).body as { visualFile: string };

      const response = await addImage(visualFile);

      expect(response.status).toBe(400);
      // les seize éléments de départ, rien de plus
      expect(await prisma.element.count({ where: { projectId } })).toBe(16);
    });
  });
});
