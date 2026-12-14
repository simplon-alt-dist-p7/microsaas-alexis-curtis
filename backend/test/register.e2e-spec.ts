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
import { hashAccountToken } from '../src/auth/account-token.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { buildRegistration, type RegistrationInput } from './factories.js';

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
      .send(registration);
  }

  // L'e-mail que l'application a confié à Resend : le corps de la requête est du JSON.
  function sentEmail(): SentEmail {
    const [, options] = fetchSpy.mock.calls[0];
    return JSON.parse(options?.body as string) as SentEmail;
  }

  // Le lien de confirmation, tiré du texte de l'e-mail envoyé.
  function confirmationLink(): URL {
    const linkLine = sentEmail()
      .text.split('\n')
      .find((line) => line.startsWith('http'));
    return new URL(linkLine ?? '');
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
      'http://localhost:3000/confirm-email',
    );
  });

  it('ne garde en base que l’empreinte du jeton envoyé', async () => {
    await register(buildRegistration());

    const tokenValue = confirmationLink().searchParams.get('token') ?? '';
    const token = await prisma.accountToken.findFirstOrThrow({
      select: { purpose: true, tokenHash: true },
    });
    expect(token).toEqual({
      purpose: 'email_confirmation',
      tokenHash: hashAccountToken(tokenValue),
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

  it('répond de la même façon à une adresse déjà inscrite', async () => {
    const first = await register(buildRegistration());

    const second = await register(buildRegistration({ name: 'Sam Carter' }));

    expect(second.status).toBe(first.status);
    expect(second.body).toEqual(first.body);
  });

  it('ne crée ni second compte ni second e-mail pour une adresse déjà inscrite, quelle que soit sa casse', async () => {
    await register(buildRegistration());

    await register(buildRegistration({ email: 'MARIE.DUBOIS@example.com' }));

    expect(await prisma.user.count()).toBe(1);
    expect(fetchSpy).toHaveBeenCalledOnce();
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
