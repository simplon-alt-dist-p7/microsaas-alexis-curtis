import { Injectable } from '@nestjs/common';
import {
  AccountToken,
  type AccountTokenPurpose,
} from '../auth/account-token.js';
import { Session } from '../auth/session.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  isInterfaceLanguage,
  type InterfaceLanguage,
} from './interface-language.js';
import { User } from './user.js';

export type NewUser = {
  email: string;
  name: string;
  interfaceLanguage: InterfaceLanguage;
  passwordHash: string;
};

export type NewConfirmationToken = {
  tokenHash: string;
  expirationDate: Date;
};

export type NewSession = {
  userId: number;
  tokenHash: string;
  creationDate: Date;
  expirationDate: Date;
};

// Les colonnes de t_users dont le domaine a besoin.
const USER_COLUMNS = {
  id: true,
  email: true,
  name: true,
  interfaceLanguage: true,
  passwordHash: true,
  emailConfirmationDate: true,
} as const;

type UserRow = {
  id: number;
  email: string;
  name: string;
  interfaceLanguage: string;
  passwordHash: string;
  emailConfirmationDate: Date | null;
};

// Traduit une ligne de t_users en objet du domaine.
function toUser(row: UserRow): User {
  // la base n'accepte que fr et en : cette vérification le rend visible à TypeScript
  if (!isInterfaceLanguage(row.interfaceLanguage)) {
    throw new Error(`Langue d'interface inconnue : ${row.interfaceLanguage}`);
  }
  return new User(
    row.id,
    row.email,
    row.name,
    row.interfaceLanguage,
    row.passwordHash,
    row.emailConfirmationDate,
  );
}

// Seul point d'accès aux comptes dans la base : le reste du back ne parle pas à Prisma.
@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Enregistre une inscription en attente de confirmation, avec son jeton : un nouveau compte,
  // ou le remplacement d'une inscription jamais confirmée, pour qu'un lien expiré ne bloque pas
  // l'adresse. Renvoie false, sans rien changer, si l'adresse est celle d'un compte confirmé.
  async savePendingRegistration(
    newUser: NewUser,
    confirmationToken: NewConfirmationToken,
  ): Promise<boolean> {
    const tokenData = {
      purpose: 'email_confirmation',
      tokenHash: confirmationToken.tokenHash,
      expirationDate: confirmationToken.expirationDate,
    };
    try {
      return await this.prisma.$transaction(async (transaction) => {
        // l'adresse arrive en minuscules (RegisterDto), comme toutes celles de la base
        const existingUser = await transaction.user.findFirst({
          where: { email: newUser.email },
          select: { id: true, emailConfirmationDate: true },
        });
        if (existingUser === null) {
          await transaction.user.create({
            data: {
              email: newUser.email,
              name: newUser.name,
              interfaceLanguage: newUser.interfaceLanguage,
              passwordHash: newUser.passwordHash,
              accountTokens: { create: tokenData },
            },
            select: { id: true },
          });
          return true;
        }
        if (existingUser.emailConfirmationDate !== null) {
          return false;
        }
        // La nouvelle inscription remplace l'ancienne, et son lien remplace l'ancien lien.
        await transaction.accountToken.deleteMany({
          where: { userId: existingUser.id, purpose: 'email_confirmation' },
        });
        await transaction.user.update({
          where: { id: existingUser.id },
          data: {
            name: newUser.name,
            interfaceLanguage: newUser.interfaceLanguage,
            passwordHash: newUser.passwordHash,
            accountTokens: { create: tokenData },
          },
          select: { id: true },
        });
        return true;
      });
    } catch (error) {
      // Deux premières inscriptions simultanées de la même adresse : l'index unique de t_users
      // (insensible à la casse) n'en laisse passer qu'une, l'autre repart sans rien enregistrer.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return false;
      }
      throw error;
    }
  }

  // Le compte d'une adresse ; null si aucun compte ne la porte.
  async findUserByEmail(email: string): Promise<User | null> {
    // l'adresse arrive en minuscules (LoginDto), comme toutes celles de la base
    const row = await this.prisma.user.findFirst({
      where: { email },
      select: USER_COLUMNS,
    });
    if (row === null) {
      return null;
    }
    return toUser(row);
  }

  async createSession(newSession: NewSession): Promise<void> {
    await this.prisma.session.create({
      data: {
        userId: newSession.userId,
        tokenHash: newSession.tokenHash,
        creationDate: newSession.creationDate,
        expirationDate: newSession.expirationDate,
      },
      select: { id: true },
    });
  }

  // La session d'un jeton, retrouvée par son empreinte ; null si elle n'existe pas ou plus.
  async findSession(tokenHash: string): Promise<Session | null> {
    const row = await this.prisma.session.findUnique({
      where: { tokenHash },
      select: { userId: true, tokenHash: true, expirationDate: true },
    });
    if (row === null) {
      return null;
    }
    return new Session(row.userId, row.tokenHash, row.expirationDate);
  }

  // Ferme une session. Sans effet si elle n'existe pas ou plus.
  async deleteSession(tokenHash: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { tokenHash } });
  }

  // Le compte d'un identifiant ; null s'il n'existe plus.
  async findUserById(id: number): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: USER_COLUMNS,
    });
    if (row === null) {
      return null;
    }
    return toUser(row);
  }

  // Le jeton d'un usage donné, retrouvé par son empreinte ; null s'il n'existe pas ou plus.
  async findAccountToken(
    tokenHash: string,
    purpose: AccountTokenPurpose,
  ): Promise<AccountToken | null> {
    const row = await this.prisma.accountToken.findUnique({
      where: { tokenHash, purpose },
      select: { userId: true, tokenHash: true, expirationDate: true },
    });
    if (row === null) {
      return null;
    }
    return new AccountToken(
      row.userId,
      purpose,
      row.tokenHash,
      row.expirationDate,
    );
  }

  // Confirme l'adresse du compte et consomme son jeton, d'un seul tenant.
  // Renvoie false, sans rien confirmer, si le jeton a servi entre-temps.
  async confirmEmail(
    token: AccountToken,
    confirmationDate: Date,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      // C'est la base qui tranche : de deux confirmations simultanées avec le même jeton,
      // une seule le supprime, et l'autre repart sans rien changer.
      const deletion = await transaction.accountToken.deleteMany({
        where: { tokenHash: token.tokenHash },
      });
      if (deletion.count === 0) {
        return false;
      }
      await transaction.user.update({
        where: { id: token.userId },
        data: { emailConfirmationDate: confirmationDate },
        select: { id: true },
      });
      return true;
    });
  }
}
