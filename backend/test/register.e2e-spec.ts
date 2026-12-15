import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { verify } from 'argon2';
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
import { hashSecretToken } from '../src/auth/secret-token.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  buildRegistration,
  FRONTEND_ORIGIN,
  type RegistrationInput,
} from './factories.js';

type SentEmail = { from: string; to: string; subject: string; text: string };

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

// Test d'intégration de la route d'inscription : la vraie application et la vraie base de test.
// Seul Resend, service externe, est remplacé par une doublure : aucun e-mail ne part.
// Les règles de saisie, une à une, sont testées sur le DTO (register.dto.spec.ts).
describe("L'inscription", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // chaque test part d'une base sans compte ; les jetons partent avec (ON DELETE CASCADE)
    await prisma.user.deleteMany();
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ id: 'e-mail-de-test' }));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await app.close();
  });

  function register(registration: RegistrationInput) {
    return request(app.getHttpServer())
      .post('/auth/register')
      .set('Origin', FRONTEND_ORIGIN)
      .send(registration);
  }

  // Un e-mail que l'application a confié à Resend, le premier par défaut :
  // le corps de la requête est du JSON.
  function sentEmail(sendingIndex = 0): SentEmail {
    const [, options] = fetchSpy.mock.calls[sendingIndex];
    return JSON.parse(options?.body as string) as SentEmail;
  }

  // Le lien de confirmation, tiré du texte d'un e-mail envoyé.
  function confirmationLink(sendingIndex = 0): URL {
    const linkLine = sentEmail(sendingIndex)
      .text.split('\n')
      .find((line) => line.startsWith('http'));
    return new URL(linkLine ?? '');
  }

  // La valeur du jeton que porte le lien d'un e-mail envoyé.
  function sentTokenValue(sendingIndex = 0): string {
    return confirmationLink(sendingIndex).searchParams.get('token') ?? '';
  }

  it('crée un compte non confirmé, avec les données du formulaire', async () => {
    const response = await register(buildRegistration());

    expect(response.status).toBe(201);
    const users = await prisma.user.findMany({
      select: {
        name: true,
        email: true,
        interfaceLanguage: true,
        emailConfirmationDate: true,
      },
    });
    expect(users).toEqual([
      {
        name: 'Marie Dubois',
        email: 'marie.dubois@example.com',
        interfaceLanguage: 'fr',
        emailConfirmationDate: null,
      },
    ]);
  });

  it('range l’adresse en minuscules dans la base', async () => {
    await register(buildRegistration({ email: 'Marie.Dubois@Example.com' }));

    const user = await prisma.user.findFirstOrThrow({
      select: { email: true },
    });
    expect(user.email).toBe('marie.dubois@example.com');
  });

  it('ne garde du mot de passe que son empreinte Argon2id', async () => {
    const password = 'essai-curtis-2026';

    await register(buildRegistration({ password }));

    const user = await prisma.user.findFirstOrThrow({
      select: { passwordHash: true },
    });
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await verify(user.passwordHash, password)).toBe(true);
  });

  it('envoie à l’adresse inscrite un lien vers la page de confirmation du front', async () => {
    await register(buildRegistration());

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(sentEmail().to).toBe('marie.dubois@example.com');
    const link = confirmationLink();
    expect(link.origin + link.pathname).toBe(
      'http://localhost:3000/fr/confirm-email',
    );
  });

  it('ne garde en base que l’empreinte du jeton envoyé', async () => {
    await register(buildRegistration());

    const token = await prisma.accountToken.findFirstOrThrow({
      select: { purpose: true, tokenHash: true },
    });
    expect(token).toEqual({
      purpose: 'email_confirmation',
      tokenHash: hashSecretToken(sentTokenValue()),
    });
  });

  it('rend le lien valable 24 heures', async () => {
    const requestTime = Date.now();

    await register(buildRegistration());

    const responseTime = Date.now();
    const token = await prisma.accountToken.findFirstOrThrow({
      select: { expirationDate: true },
    });
    const validity = 24 * MILLISECONDS_PER_HOUR;
    expect(token.expirationDate.getTime()).toBeGreaterThanOrEqual(
      requestTime + validity,
    );
    expect(token.expirationDate.getTime()).toBeLessThanOrEqual(
      responseTime + validity,
    );
  });

  it('écrit l’e-mail dans la langue du compte', async () => {
    await register(buildRegistration({ interfaceLanguage: 'en' }));

    expect(sentEmail().subject).toBe('Confirm your email address');
  });

  it('ouvre la page de confirmation dans la langue du compte', async () => {
    await register(buildRegistration({ interfaceLanguage: 'en' }));

    expect(confirmationLink().pathname).toBe('/en/confirm-email');
  });

  it('répond de la même façon à une adresse déjà inscrite', async () => {
    const first = await register(buildRegistration());

    const second = await register(buildRegistration({ name: 'Sam Carter' }));

    expect(second.status).toBe(first.status);
    expect(second.body).toEqual(first.body);
  });

  it('ne change rien et n’envoie rien pour une adresse déjà confirmée, quelle que soit sa casse', async () => {
    await register(buildRegistration());
    await prisma.user.updateMany({
      data: { emailConfirmationDate: new Date() },
    });

    await register(
      buildRegistration({
        email: 'MARIE.DUBOIS@example.com',
        name: 'Sam Carter',
      }),
    );

    const users = await prisma.user.findMany({ select: { name: true } });
    expect(users).toEqual([{ name: 'Marie Dubois' }]);
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it('remplace une inscription jamais confirmée par la nouvelle, quelle que soit la casse de l’adresse', async () => {
    await register(buildRegistration());

    await register(
      buildRegistration({
        email: 'MARIE.DUBOIS@example.com',
        name: 'Sam Carter',
        password: 'nouveau-mot-de-passe',
        interfaceLanguage: 'en',
      }),
    );

    const users = await prisma.user.findMany({
      select: { name: true, interfaceLanguage: true, passwordHash: true },
    });
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({
      name: 'Sam Carter',
      interfaceLanguage: 'en',
    });
    expect(await verify(users[0].passwordHash, 'nouveau-mot-de-passe')).toBe(
      true,
    );
  });

  it('envoie un nouveau lien et rend l’ancien inutilisable quand une inscription non confirmée est remplacée', async () => {
    await register(buildRegistration());

    await register(buildRegistration({ name: 'Sam Carter' }));

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const tokens = await prisma.accountToken.findMany({
      select: { tokenHash: true },
    });
    expect(tokens).toEqual([{ tokenHash: hashSecretToken(sentTokenValue(1)) }]);
  });

  it('refuse un formulaire invalide, sans créer de compte ni envoyer d’e-mail', async () => {
    const response = await register(
      buildRegistration({ email: 'marie.dubois' }),
    );

    expect(response.status).toBe(400);
    expect(await prisma.user.count()).toBe(0);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('refuse un champ inconnu du formulaire', async () => {
    const response = await register(buildRegistration({ isAdmin: true }));

    expect(response.status).toBe(400);
  });

  it('répond 500 quand Resend refuse l’e-mail', async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 500 }));

    const response = await register(buildRegistration());

    expect(response.status).toBe(500);
  });
});
