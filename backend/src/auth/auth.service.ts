import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service.js';
import { UsersRepository } from '../users/users.repository.js';
import {
  createAccountToken,
  EMAIL_CONFIRMATION_VALIDITY_HOURS,
} from './account-token.js';
import { confirmationEmail } from './confirmation-email.js';
import { hashPassword } from './password.js';
import { RegisterDto } from './register.dto.js';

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
  // elle ne révèle pas qui a un compte (ARCHITECTURE § 5).
  async register(registration: RegisterDto): Promise<void> {
    const { email, name, interfaceLanguage } = registration;
    // haché dans tous les cas : sinon une adresse déjà inscrite répondrait bien plus vite
    const passwordHash = await hashPassword(registration.password);
    const confirmationToken = createAccountToken(
      EMAIL_CONFIRMATION_VALIDITY_HOURS,
    );

    const isCreated = await this.usersRepository.createWithConfirmationToken(
      { email, name, interfaceLanguage, passwordHash },
      {
        tokenHash: confirmationToken.tokenHash,
        expirationDate: confirmationToken.expirationDate,
      },
    );
    if (!isCreated) {
      return;
    }

    const link = this.confirmationLink(confirmationToken.value);
    const { subject, text } = confirmationEmail(link, interfaceLanguage);
    await this.mailService.send({ to: email, subject, text });
  }

  // Le lien ouvre une page du front, qui transmet le jeton à l'API.
  private confirmationLink(tokenValue: string): string {
    const link = new URL('/confirm-email', this.frontendUrl);
    link.searchParams.set('token', tokenValue);
    return link.toString();
  }
}
