import { createSecretToken } from '../src/auth/secret-token.js';
import { SESSION_VALIDITY_HOURS } from '../src/auth/session.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

// Les fabriques de données de test : les valeurs par défaut vivent ici, une seule fois,
// et chaque test ne change que ce qui compte pour lui.

// L'origine du front, celle de FRONTEND_URL dans vitest.config.e2e.ts. Un navigateur l'envoie
// dans l'en-tête Origin de chaque écriture, et l'API refuse les écritures qui ne la portent pas.
export const FRONTEND_ORIGIN = 'http://localhost:3000';

export type RegistrationInput = Record<string, unknown>;

// Une inscription valide, telle que le formulaire l'envoie.
export function buildRegistration(
  changes: RegistrationInput = {},
): RegistrationInput {
  return {
    name: 'Marie Dubois',
    email: 'marie.dubois@example.com',
    password: 'essai-curtis-2026',
    interfaceLanguage: 'fr',
    ...changes,
  };
}

// Un compte confirmé, écrit directement en base. Son mot de passe n'est pas en jeu :
// une empreinte factice suffit. Renvoie son identifiant.
export async function createConfirmedAccount(
  prisma: PrismaService,
  email: string,
): Promise<number> {
  const user = await prisma.user.create({
    data: {
      email,
      name: 'Marie Dubois',
      interfaceLanguage: 'fr',
      passwordHash: 'empreinte-de-test',
      emailConfirmationDate: new Date(),
    },
    select: { id: true },
  });
  return user.id;
}

// Une session ouverte pour ce compte, valable 30 jours. Renvoie la valeur de son jeton,
// celle que porte le cookie.
export async function openSession(
  prisma: PrismaService,
  userId: number,
): Promise<string> {
  const token = createSecretToken(SESSION_VALIDITY_HOURS);
  await prisma.session.create({
    data: {
      userId,
      tokenHash: token.tokenHash,
      creationDate: new Date(),
      expirationDate: token.expirationDate,
    },
  });
  return token.value;
}
