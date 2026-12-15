import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import {
  createSecretToken,
  hashSecretToken,
} from '../src/auth/secret-token.js';
import { SESSION_VALIDITY_HOURS } from '../src/auth/session.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { FRONTEND_ORIGIN } from './factories.js';

const EMAIL = 'marie.dubois@example.com';
const PASSWORD = 'essai-curtis-2026';
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

type AccountChanges = { isConfirmed?: boolean };

// Test d'intégration de la session : la vraie application et la vraie base de test.
// Ces routes n'envoient aucun e-mail : rien n'est remplacé par une doublure.
describe('La session', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // chaque test part d'une base sans compte ; sessions et jetons partent avec (ON DELETE CASCADE)
    await prisma.user.deleteMany();
  });

  afterEach(async () => {
    await app.close();
  });

  // Un compte dont on connaît le mot de passe ; son adresse est confirmée, sauf mention contraire.
  // Renvoie son identifiant.
  async function createAccount(changes: AccountChanges = {}): Promise<number> {
    const user = await prisma.user.create({
      data: {
        email: EMAIL,
        name: 'Marie Dubois',
        interfaceLanguage: 'fr',
        passwordHash: await hashPassword(PASSWORD),
        emailConfirmationDate:
          changes.isConfirmed === false ? null : new Date(),
      },
      select: { id: true },
    });
    return user.id;
  }

  // Une session du compte, qui expire à cette date. Elle a été ouverte 30 jours plus tôt,
  // comme une vraie : la base exige une expiration postérieure à l'ouverture.
  // Renvoie la valeur de son jeton, celle que porterait le cookie.
  async function createSession(
    userId: number,
    expirationDate: Date,
  ): Promise<string> {
    const token = createSecretToken(SESSION_VALIDITY_HOURS);
    const validity = SESSION_VALIDITY_HOURS * MILLISECONDS_PER_HOUR;
    await prisma.session.create({
      data: {
        userId,
        tokenHash: token.tokenHash,
        creationDate: new Date(expirationDate.getTime() - validity),
        expirationDate,
      },
    });
    return token.value;
  }

  function oneSecondAgo(): Date {
    return new Date(Date.now() - 1000);
  }

  // La route protégée GET /auth/me, avec le cookie de session s'il y a un jeton.
  function currentUser(sessionToken: string | null) {
    const call = request(app.getHttpServer()).get('/auth/me');
    if (sessionToken === null) {
      return call;
    }
    return call.set('Cookie', `session=${sessionToken}`);
  }

  // La déconnexion, avec le cookie de session s'il y a un jeton.
  function logout(sessionToken: string | null) {
    const call = request(app.getHttpServer())
      .post('/auth/logout')
      .set('Origin', FRONTEND_ORIGIN);
    if (sessionToken === null) {
      return call;
    }
    return call.set('Cookie', `session=${sessionToken}`);
  }

  function login(email: string, password: string) {
    return request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', FRONTEND_ORIGIN)
      .send({ email, password });
  }

  // Les lignes de l'en-tête Set-Cookie. Les types de supertest le déclarent comme un texte,
  // mais Node le donne sous forme de tableau : il est vérifié avant d'être lu.
  function setCookieLines(response: request.Response): string[] {
    const header: unknown = response.headers['set-cookie'];
    if (!Array.isArray(header)) {
      return [];
    }
    return header.filter(
      (line: unknown): line is string => typeof line === 'string',
    );
  }

  // Le cookie de session posé par une réponse ; '' si elle n'en pose pas.
  function sessionCookie(response: request.Response): string {
    const cookie = setCookieLines(response).find((line) =>
      line.startsWith('session='),
    );
    return cookie ?? '';
  }

  // La valeur du jeton, au début du cookie : « session=valeur; Path=/; … ».
  function sessionTokenValue(cookie: string): string {
    return cookie.split(';')[0].slice('session='.length);
  }

  describe('La connexion', () => {
    it('pose le jeton de session dans un cookie httpOnly, Secure et SameSite=Lax', async () => {
      await createAccount();

      const response = await login(EMAIL, PASSWORD);

      expect(response.status).toBe(204);
      const cookie = sessionCookie(response);
      expect(cookie).toMatch(/^session=[\w-]{43}; /);
      expect(cookie).toContain('Path=/');
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('Secure');
      expect(cookie).toContain('SameSite=Lax');
    });

    it('ne garde en base que l’empreinte du jeton de session', async () => {
      await createAccount();

      const response = await login(EMAIL, PASSWORD);

      const session = await prisma.session.findFirstOrThrow({
        select: { tokenHash: true },
      });
      expect(session.tokenHash).toBe(
        hashSecretToken(sessionTokenValue(sessionCookie(response))),
      );
    });

    it('ouvre une session valable 30 jours', async () => {
      await createAccount();
      const requestTime = Date.now();

      await login(EMAIL, PASSWORD);

      const responseTime = Date.now();
      const session = await prisma.session.findFirstOrThrow({
        select: { expirationDate: true },
      });
      const validity = 30 * 24 * MILLISECONDS_PER_HOUR;
      expect(session.expirationDate.getTime()).toBeGreaterThanOrEqual(
        requestTime + validity,
      );
      expect(session.expirationDate.getTime()).toBeLessThanOrEqual(
        responseTime + validity,
      );
    });

    it('accepte l’adresse quelle que soit sa casse', async () => {
      await createAccount();

      const response = await login('MARIE.DUBOIS@example.com', PASSWORD);

      expect(response.status).toBe(204);
    });

    it('refuse un mot de passe faux, sans ouvrir de session', async () => {
      await createAccount();

      const response = await login(EMAIL, 'pas-le-bon-mot-de-passe');

      expect(response.status).toBe(401);
      expect(sessionCookie(response)).toBe('');
      expect(await prisma.session.count()).toBe(0);
    });

    it('répond de la même façon à une adresse inconnue et à un mot de passe faux', async () => {
      await createAccount();

      const wrongPassword = await login(EMAIL, 'pas-le-bon-mot-de-passe');
      const unknownEmail = await login('inconnu@example.com', PASSWORD);

      expect(unknownEmail.status).toBe(wrongPassword.status);
      expect(unknownEmail.body).toEqual(wrongPassword.body);
    });

    it('refuse une adresse non confirmée, même avec le bon mot de passe', async () => {
      await createAccount({ isConfirmed: false });

      const response = await login(EMAIL, PASSWORD);

      expect(response.status).toBe(403);
      expect(await prisma.session.count()).toBe(0);
    });

    it('ne révèle pas qu’une adresse attend sa confirmation à qui se trompe de mot de passe', async () => {
      await createAccount({ isConfirmed: false });

      const response = await login(EMAIL, 'pas-le-bon-mot-de-passe');

      expect(response.status).toBe(401);
    });

    it('refuse un formulaire sans mot de passe', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', FRONTEND_ORIGIN)
        .send({ email: EMAIL });

      expect(response.status).toBe(400);
    });

    it('limite les essais : la sixième tentative en une minute reçoit 429, même avec le bon mot de passe', async () => {
      await createAccount();
      for (let attempt = 1; attempt <= 5; attempt++) {
        await login(EMAIL, 'pas-le-bon-mot-de-passe');
      }

      const response = await login(EMAIL, PASSWORD);

      expect(response.status).toBe(429);
      expect(await prisma.session.count()).toBe(0);
    });
  });

  describe('Une route protégée par la session', () => {
    it('ne limite pas la lecture du compte, que le front appelle à chaque page', async () => {
      for (let call = 1; call <= 5; call++) {
        await currentUser(null);
      }

      const response = await currentUser(null);

      expect(response.status).toBe(401);
    });

    it('donne le profil de l’utilisateur connecté, sans son mot de passe', async () => {
      await createAccount();
      const loginResponse = await login(EMAIL, PASSWORD);

      const response = await currentUser(
        sessionTokenValue(sessionCookie(loginResponse)),
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        name: 'Marie Dubois',
        email: EMAIL,
        interfaceLanguage: 'fr',
      });
    });

    it('répond 401 sans cookie de session', async () => {
      const response = await currentUser(null);

      expect(response.status).toBe(401);
    });

    it('répond 401 à un jeton de session inconnu', async () => {
      await createAccount();
      const unknownToken = createSecretToken(SESSION_VALIDITY_HOURS).value;

      const response = await currentUser(unknownToken);

      expect(response.status).toBe(401);
    });

    it('répond 401 à une session expirée', async () => {
      const userId = await createAccount();
      const expiredToken = await createSession(userId, oneSecondAgo());

      const response = await currentUser(expiredToken);

      expect(response.status).toBe(401);
    });
  });

  describe('La déconnexion', () => {
    it('ferme la session : son jeton ne donne plus accès', async () => {
      await createAccount();
      const loginResponse = await login(EMAIL, PASSWORD);
      const sessionToken = sessionTokenValue(sessionCookie(loginResponse));

      const response = await logout(sessionToken);

      expect(response.status).toBe(204);
      expect(await prisma.session.count()).toBe(0);
      expect((await currentUser(sessionToken)).status).toBe(401);
    });

    it('efface le cookie de session du navigateur', async () => {
      await createAccount();
      const loginResponse = await login(EMAIL, PASSWORD);

      const response = await logout(
        sessionTokenValue(sessionCookie(loginResponse)),
      );

      // un cookie vide, expiré depuis 1970 : le navigateur le supprime
      expect(sessionCookie(response)).toMatch(/^session=; /);
      expect(sessionCookie(response)).toContain('Expires=Thu, 01 Jan 1970');
    });

    it('répond 204 sans cookie de session, sans fermer aucune session', async () => {
      await createAccount();
      await login(EMAIL, PASSWORD);

      const response = await logout(null);

      expect(response.status).toBe(204);
      expect(await prisma.session.count()).toBe(1);
    });
  });
});
