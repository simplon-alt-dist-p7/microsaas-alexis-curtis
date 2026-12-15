import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { hashSecretToken } from '../src/auth/secret-token.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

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
  async function createAccount(changes: AccountChanges = {}): Promise<void> {
    await prisma.user.create({
      data: {
        email: EMAIL,
        name: 'Marie Dubois',
        interfaceLanguage: 'fr',
        passwordHash: await hashPassword(PASSWORD),
        emailConfirmationDate:
          changes.isConfirmed === false ? null : new Date(),
      },
    });
  }

  function login(email: string, password: string) {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password });
  }

  // Les lignes de l'en-tête Set-Cookie. Les types de supertest le déclarent comme un texte,
  // mais Node le donne sous forme de tableau : il est vérifié avant d'être lu.
  function setCookieLines(response: request.Response): string[] {
    const header: unknown = response.headers['set-cookie'];
    if (!Array.isArray(header)) {
      return [];
    }
    return header.filter((line: unknown) => typeof line === 'string');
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
        .send({ email: EMAIL });

      expect(response.status).toBe(400);
    });
  });
});
