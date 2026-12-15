import { Injectable } from '@nestjs/common';
import {
  AccountToken,
  type AccountTokenPurpose,
} from '../auth/account-token.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { InterfaceLanguage } from './interface-language.js';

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
