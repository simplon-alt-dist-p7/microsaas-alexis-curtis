import { InterfaceLanguage } from './interface-language.js';

// Un compte. Il ne permet de se connecter qu'une fois son adresse confirmée (ARCHITECTURE § 5).
export class User {
  constructor(
    readonly id: number,
    readonly email: string,
    readonly name: string,
    readonly interfaceLanguage: InterfaceLanguage,
    readonly passwordHash: string,
    readonly emailConfirmationDate: Date | null,
  ) {}

  isConfirmed(): boolean {
    return this.emailConfirmationDate !== null;
  }
}
