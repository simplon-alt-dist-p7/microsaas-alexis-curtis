import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import {
  EMAIL_CONFIRMATION_VALIDITY_HOURS,
  type AccountTokenPurpose,
} from '../src/auth/account-token.js';
import { createSecretToken } from '../src/auth/secret-token.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { FRONTEND_ORIGIN } from './factories.js';

type AccountChanges = {
  email?: string;
  purpose?: AccountTokenPurpose;
  expirationDate?: Date;
};

// Test d'intégration de la confirmation de l'adresse : la vraie application et la vraie base de test.
// La route n'envoie aucun e-mail : rien n'est remplacé par une doublure.
describe("La confirmation de l'adresse", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    // chaque test part d'une base sans compte ; les jetons partent avec (ON DELETE CASCADE)
    await prisma.user.deleteMany();
  });

  afterEach(async () => {
    await app.close();
  });

  // Un compte non confirmé et son jeton de confirmation. Renvoie la valeur du jeton,
  // celle que porte le lien de l'e-mail.
  async function createUnconfirmedAccount(
    changes: AccountChanges = {},
  ): Promise<string> {
    const token = createSecretToken(EMAIL_CONFIRMATION_VALIDITY_HOURS);
    await prisma.user.create({
      data: {
        email: changes.email ?? 'marie.dubois@example.com',
        name: 'Marie Dubois',
        interfaceLanguage: 'fr',
        // la connexion n'est pas en jeu ici : une empreinte factice suffit
        passwordHash: 'empreinte-de-test',
        accountTokens: {
          create: {
            purpose: changes.purpose ?? 'email_confirmation',
            tokenHash: token.tokenHash,
            expirationDate: changes.expirationDate ?? token.expirationDate,
          },
        },
      },
    });
    return token.value;
  }

  function confirmEmail(token: string) {
    return request(app.getHttpServer())
      .post('/auth/confirm-email')
      .set('Origin', FRONTEND_ORIGIN)
      .send({ token });
  }

  async function confirmationDate(): Promise<Date | null> {
    const user = await prisma.user.findFirstOrThrow({
      select: { emailConfirmationDate: true },
    });
    return user.emailConfirmationDate;
  }

  function oneSecondAgo(): Date {
    return new Date(Date.now() - 1000);
  }

  it("confirme l'adresse avec le jeton du lien", async () => {
    const token = await createUnconfirmedAccount();

    const response = await confirmEmail(token);

    expect(response.status).toBe(204);
    expect(await confirmationDate()).toBeInstanceOf(Date);
  });

  it('consomme le jeton, qui ne sert qu’une fois', async () => {
    const token = await createUnconfirmedAccount();
    await confirmEmail(token);

    const secondResponse = await confirmEmail(token);

    expect(secondResponse.status).toBe(400);
    expect(await prisma.accountToken.count()).toBe(0);
  });

  it('refuse un lien expiré, sans confirmer l’adresse', async () => {
    const token = await createUnconfirmedAccount({
      expirationDate: oneSecondAgo(),
    });

    const response = await confirmEmail(token);

    expect(response.status).toBe(400);
    expect(await confirmationDate()).toBeNull();
  });

  it('refuse un jeton inconnu, sans confirmer l’adresse', async () => {
    await createUnconfirmedAccount();
    const unknownToken = createSecretToken(
      EMAIL_CONFIRMATION_VALIDITY_HOURS,
    ).value;

    const response = await confirmEmail(unknownToken);

    expect(response.status).toBe(400);
    expect(await confirmationDate()).toBeNull();
  });

  it('refuse le jeton d’un autre usage, comme la réinitialisation du mot de passe', async () => {
    const token = await createUnconfirmedAccount({ purpose: 'password_reset' });

    const response = await confirmEmail(token);

    expect(response.status).toBe(400);
    expect(await confirmationDate()).toBeNull();
  });

  it('refuse un jeton mal formé', async () => {
    const response = await confirmEmail('pas-un-jeton');

    expect(response.status).toBe(400);
  });

  it('répond de la même façon à un lien expiré, déjà utilisé ou inconnu', async () => {
    const expiredToken = await createUnconfirmedAccount({
      email: 'lien.expire@example.com',
      expirationDate: oneSecondAgo(),
    });
    const usedToken = await createUnconfirmedAccount({
      email: 'lien.utilise@example.com',
    });
    await confirmEmail(usedToken);
    const unknownToken = createSecretToken(
      EMAIL_CONFIRMATION_VALIDITY_HOURS,
    ).value;

    const expiredResponse = await confirmEmail(expiredToken);
    const usedResponse = await confirmEmail(usedToken);
    const unknownResponse = await confirmEmail(unknownToken);

    expect(usedResponse.body).toEqual(expiredResponse.body);
    expect(unknownResponse.body).toEqual(expiredResponse.body);
  });
});
