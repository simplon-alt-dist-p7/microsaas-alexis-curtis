import { Injectable } from '@nestjs/common';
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

  // Enregistre un compte non confirmé avec son jeton de confirmation.
  // Renvoie false, sans rien enregistrer, si l'adresse est déjà inscrite.
  async createWithConfirmationToken(
    newUser: NewUser,
    confirmationToken: NewConfirmationToken,
  ): Promise<boolean> {
    try {
      // écriture imbriquée : Prisma enregistre le compte et son jeton dans une même transaction
      await this.prisma.user.create({
        data: {
          email: newUser.email,
          name: newUser.name,
          interfaceLanguage: newUser.interfaceLanguage,
          passwordHash: newUser.passwordHash,
          accountTokens: {
            create: {
              purpose: 'email_confirmation',
              tokenHash: confirmationToken.tokenHash,
              expirationDate: confirmationToken.expirationDate,
            },
          },
        },
        select: { id: true },
      });
      return true;
    } catch (error) {
      // C'est la base qui tranche, par l'index unique de t_users (insensible à la casse),
      // même si deux inscriptions de la même adresse arrivent en même temps.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return false;
      }
      throw error;
    }
  }
}
