import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service.js';
import { UsersRepository } from '../users/users.repository.js';
import { EMAIL_CONFIRMATION_VALIDITY_HOURS } from './account-token.js';
import { confirmationEmail } from './confirmation-email.js';
import { hashPassword } from './password.js';
import { RegisterDto } from './register.dto.js';
import { createSecretToken, hashSecretToken } from './secret-token.js';

// Une seule réponse pour un lien inconnu, expiré ou déjà utilisé : le front affiche
// un seul message, et la réponse n'apprend rien sur les jetons qui existent.
const INVALID_LINK_MESSAGE = 'Invalid or expired link';

@Injectable()
export class AuthService {
  private readonly frontendUrl: string;

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly mailService: MailService,
    configService: ConfigService,
  ) {
    this.frontendUrl = configService.getOrThrow<string>('FRONTEND_URL');
  }

  // Inscription. La réponse est la même que l'adresse soit nouvelle ou déjà inscrite :
  // elle ne révèle pas qui a un compte (ARCHITECTURE § 5). Une inscription jamais confirmée
  // est remplacée par la nouvelle, qui reçoit son propre lien.
  async register(registration: RegisterDto): Promise<void> {
    const { email, name, interfaceLanguage } = registration;
    // haché dans tous les cas : sinon une adresse déjà inscrite répondrait bien plus vite
    const passwordHash = await hashPassword(registration.password);
    const confirmationToken = createSecretToken(
      EMAIL_CONFIRMATION_VALIDITY_HOURS,
    );

    const isSaved = await this.usersRepository.savePendingRegistration(
      { email, name, interfaceLanguage, passwordHash },
      {
        tokenHash: confirmationToken.tokenHash,
        expirationDate: confirmationToken.expirationDate,
      },
    );
    if (!isSaved) {
      return;
    }

    const link = this.confirmationLink(confirmationToken.value);
    const { subject, text } = confirmationEmail(link, interfaceLanguage);
    await this.mailService.send({ to: email, subject, text });
  }

  // Confirmation de l'adresse par le lien de l'e-mail.
  async confirmEmail(tokenValue: string): Promise<void> {
    const now = new Date();
    const token = await this.usersRepository.findAccountToken(
      hashSecretToken(tokenValue),
      'email_confirmation',
    );
    if (token === null || token.isExpired(now)) {
      throw new BadRequestException(INVALID_LINK_MESSAGE);
    }
    const isConfirmed = await this.usersRepository.confirmEmail(token, now);
    if (!isConfirmed) {
      throw new BadRequestException(INVALID_LINK_MESSAGE);
    }
  }

  // Le lien ouvre une page du front, qui transmet le jeton à l'API.
  private confirmationLink(tokenValue: string): string {
    const link = new URL('/confirm-email', this.frontendUrl);
    link.searchParams.set('token', tokenValue);
    return link.toString();
  }
}
