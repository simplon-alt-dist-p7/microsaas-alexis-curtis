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

type TrackForm = { title: string; artist: string; durationSeconds: number };

// Test d'intégration de la liste des titres (US-03, US-05) : la vraie application et la vraie
// base de test. Les cas suivent les critères d'acceptation de #19 et #21.
describe('La liste des titres', () => {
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
    // chaque test part d'une base sans compte, puis d'un utilisateur connecté et d'un projet C60
    await prisma.user.deleteMany();
    sessionToken = await connectedUser(OWNER_EMAIL);
    projectId = await createProject('C60');
  });

  afterEach(async () => {
    await app.close();
  });

  // Un utilisateur connecté : le jeton de sa session.
  async function connectedUser(email: string): Promise<string> {
    const userId = await createConfirmedAccount(prisma, email);
    return openSession(prisma, userId);
  }

  // Un projet de l'utilisateur connecté, au format demandé. Renvoie son identifiant.
  async function createProject(formatCode: string): Promise<number> {
    await request(app.getHttpServer())
      .post('/projects')
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${sessionToken}`)
      .send({ title: `Mixtape ${formatCode}`, formatCode });
    const project = await prisma.project.findFirstOrThrow({
      where: { title: `Mixtape ${formatCode}` },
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

  // Une écriture sur la liste du projet, comme l'envoie le front : avec la session, l'origine
  // du front et la version du projet qu'il vient de lire (If-Match).
  async function write(
    method: 'post' | 'patch' | 'delete',
    path: string,
    body?: object,
    token = sessionToken,
  ): Promise<request.Response> {
    const call = request(app.getHttpServer())
      [method](`/projects/${projectId}/tracks${path}`)
      .set('Origin', FRONTEND_ORIGIN)
      .set('Cookie', `session=${token}`)
      .set('If-Match', await currentVersion());
    if (body === undefined) {
      return await call;
    }
    return await call.send(body);
  }

  function addTrack(track: TrackForm, token = sessionToken) {
    return write('post', '', track, token);
  }

  // Un morceau de trois minutes, au titre donné.
  function addTrackTitled(title: string) {
    return addTrack({ title, artist: 'Artiste', durationSeconds: 180 });
  }

  // La liste telle que la base la garde : « position. titre (face) », dans l'ordre.
  async function savedList(): Promise<string[]> {
    const tracks = await prisma.track.findMany({
      where: { projectId },
      select: { position: true, title: true, listeningSide: true },
      orderBy: { position: 'asc' },
    });
    return tracks.map(
      (track) => `${track.position}. ${track.title} (${track.listeningSide})`,
    );
  }

  // L'identifiant en base du morceau de ce titre.
  async function trackIdOf(title: string): Promise<number> {
    const track = await prisma.track.findFirstOrThrow({
      where: { projectId, title },
      select: { id: true },
    });
    return track.id;
  }

  describe('US-03 : la saisie de la liste', () => {
    it('ajoute un morceau en fin de liste', async () => {
      await addTrackTitled('Un');

      const response = await addTrackTitled('Deux');

      expect(response.status).toBe(201);
      expect(await savedList()).toEqual(['1. Un (A)', '2. Deux (A)']);
    });

    it('renvoie le projet à jour, avec un identifiant pour chaque morceau', async () => {
      const response = await addTrack({
        title: 'Lithium',
        artist: 'Nirvana',
        durationSeconds: 257,
      });

      // le projet entier, J-card comprise, est décrit par les tests de la lecture d'un projet
      expect(response.body).toMatchObject({
        id: projectId,
        title: 'Mixtape C60',
        format: { code: 'C60', sideCapacitySeconds: 1800 },
        tracks: [
          {
            id: await trackIdOf('Lithium'),
            position: 1,
            title: 'Lithium',
            artist: 'Nirvana',
            durationSeconds: 257,
            listeningSide: 'A',
          },
        ],
      });
    });

    it('modifie un morceau, qui garde sa place et sa face', async () => {
      await addTrackTitled('Un');
      await addTrackTitled('Deux');

      const response = await write('patch', '/2', {
        title: 'Heroes',
        artist: 'David Bowie',
        durationSeconds: 371,
      });

      expect(response.status).toBe(200);
      expect(await savedList()).toEqual(['1. Un (A)', '2. Heroes (A)']);
    });

    it('ne change que les champs envoyés', async () => {
      await addTrack({
        title: 'Lithium',
        artist: 'Nirvana',
        durationSeconds: 257,
      });

      await write('patch', '/1', { durationSeconds: 260 });

      const track = await prisma.track.findFirstOrThrow({
        where: { projectId },
        select: { title: true, artist: true, durationSeconds: true },
      });
      expect(track).toEqual({
        title: 'Lithium',
        artist: 'Nirvana',
        durationSeconds: 260,
      });
    });

    it('supprime un morceau et renumérote la liste sans trou', async () => {
      await addTrackTitled('Un');
      await addTrackTitled('Deux');
      await addTrackTitled('Trois');

      const response = await write('delete', '/2');

      expect(response.status).toBe(200);
      expect(await savedList()).toEqual(['1. Un (A)', '2. Trois (A)']);
    });

    it('déplace un morceau et renumérote la liste', async () => {
      await addTrackTitled('Un');
      await addTrackTitled('Deux');
      await addTrackTitled('Trois');

      const response = await write('patch', '/3', { position: 1 });

      expect(response.status).toBe(200);
      expect(await savedList()).toEqual([
        '1. Trois (A)',
        '2. Un (A)',
        '3. Deux (A)',
      ]);
    });

    it('garde l’identifiant de chaque morceau quand la liste est renumérotée', async () => {
      await addTrackTitled('Un');
      await addTrackTitled('Deux');
      await addTrackTitled('Trois');
      const idBefore = await trackIdOf('Trois');

      const response = await write('patch', '/3', { position: 1 });

      // le morceau a bien changé de place, et c'est toujours la même ligne de la base
      expect(response.status).toBe(200);
      const movedTrack = await prisma.track.findUniqueOrThrow({
        where: { id: idBefore },
        select: { position: true, title: true },
      });
      expect(movedTrack).toEqual({ position: 1, title: 'Trois' });
    });

    it('refuse un titre ou un artiste vide et une durée nulle, avec un message par champ', async () => {
      const response = await addTrack({
        title: '   ',
        artist: '',
        durationSeconds: 0,
      });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        message: expect.arrayContaining([
          expect.stringContaining('title'),
          expect.stringContaining('artist'),
          expect.stringContaining('durationSeconds'),
        ]) as unknown,
      });
      expect(await savedList()).toEqual([]);
    });

    it('laisse le projet exister quand sa liste est vidée', async () => {
      await addTrackTitled('Un');

      await write('delete', '/1');

      const response = await request(app.getHttpServer())
        .get(`/projects/${projectId}`)
        .set('Cookie', `session=${sessionToken}`);
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ tracks: [] });
    });
  });

  describe('US-05 : la répartition des faces', () => {
    it('place les morceaux sur la face A tant qu’ils y tiennent, puis sur la face B', async () => {
      projectId = await createProject('C46');

      await addTrack({ title: 'Un', artist: 'Artiste', durationSeconds: 1000 });
      await addTrack({
        title: 'Deux',
        artist: 'Artiste',
        durationSeconds: 300,
      });
      await addTrack({
        title: 'Trois',
        artist: 'Artiste',
        durationSeconds: 200,
      });

      // une face de C46 tient 1 380 s : 1 000 + 300 y tiennent, 200 de plus non
      expect(await savedList()).toEqual([
        '1. Un (A)',
        '2. Deux (A)',
        '3. Trois (B)',
      ]);
    });

    it('change la face d’un morceau, et garde ce choix quand la liste change', async () => {
      await addTrackTitled('Un');
      await addTrackTitled('Deux');

      await write('patch', '/1', { listeningSide: 'B' });
      await addTrackTitled('Trois');
      await write('delete', '/2');

      expect(await savedList()).toEqual(['1. Un (B)', '2. Trois (B)']);
    });

    it('répartit toute la liste à la demande, en repartant de zéro', async () => {
      await addTrackTitled('Un');
      await addTrackTitled('Deux');
      await write('patch', '/1', { listeningSide: 'B' });

      const response = await write('post', '/distribution');

      expect(response.status).toBe(200);
      expect(await savedList()).toEqual(['1. Un (A)', '2. Deux (A)']);
    });
  });

  describe('Les refus', () => {
    it('répond 404 à une position qui ne correspond à aucun morceau', async () => {
      await addTrackTitled('Un');

      const removal = await write('delete', '/5');
      const move = await write('patch', '/1', { position: 5 });

      expect(removal.status).toBe(404);
      expect(move.status).toBe(404);
      expect(await savedList()).toEqual(['1. Un (A)']);
    });

    it("refuse de toucher à la liste du projet d'un autre utilisateur", async () => {
      const otherToken = await connectedUser(OTHER_EMAIL);

      const response = await addTrack(
        { title: 'Intrus', artist: 'Artiste', durationSeconds: 180 },
        otherToken,
      );

      expect(response.status).toBe(403);
      expect(await savedList()).toEqual([]);
    });

    it('répond 401 sans session', async () => {
      const response = await request(app.getHttpServer())
        .post(`/projects/${projectId}/tracks`)
        .set('Origin', FRONTEND_ORIGIN)
        .send({ title: 'Un', artist: 'Artiste', durationSeconds: 180 });

      expect(response.status).toBe(401);
    });
  });

  describe('Les conflits entre deux appareils', () => {
    // Un ajout qui envoie la version qu'on lui donne (null : aucune), et non la version à jour.
    function addTrackWithVersion(version: string | null) {
      const call = request(app.getHttpServer())
        .post(`/projects/${projectId}/tracks`)
        .set('Origin', FRONTEND_ORIGIN)
        .set('Cookie', `session=${sessionToken}`);
      if (version !== null) {
        call.set('If-Match', version);
      }
      return call.send({
        title: 'Deux',
        artist: 'Artiste',
        durationSeconds: 180,
      });
    }

    it('refuse une écriture partie d’une version dépassée, sans rien changer', async () => {
      const versionReadByThisDevice = await currentVersion();
      // un autre appareil enregistre entre-temps
      await addTrackTitled('Un');

      const response = await addTrackWithVersion(versionReadByThisDevice);

      expect(response.status).toBe(412);
      expect(await savedList()).toEqual(['1. Un (A)']);
    });

    it('exige la version du projet sur toute écriture', async () => {
      const response = await addTrackWithVersion(null);

      expect(response.status).toBe(428);
      expect(await savedList()).toEqual([]);
    });

    it('refuse une version qui n’a pas la forme d’une version de projet', async () => {
      const response = await addTrackWithVersion('"pas-une-version"');

      expect(response.status).toBe(412);
      expect(await savedList()).toEqual([]);
    });

    it('rend la nouvelle version du projet après une écriture', async () => {
      const response = await addTrackTitled('Un');

      expect(response.get('ETag')).toBe(await currentVersion());
    });

    it('ne laisse passer qu’un seul de deux enregistrements simultanés partis de la même version', async () => {
      const version = await currentVersion();

      // deux appareils enregistrent au même instant, à partir de la même version
      const [first, second] = await Promise.all([
        addTrackWithVersion(version),
        addTrackWithVersion(version),
      ]);

      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 412]);
      expect(await savedList()).toEqual(['1. Deux (A)']);
    });
  });
});
