import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service.js';
import type { InterfaceLanguage } from '../users/interface-language.js';
import { UsersRepository } from '../users/users.repository.js';
import { EMAIL_CONFIRMATION_VALIDITY_HOURS } from './account-token.js';
import { confirmationEmail } from './confirmation-email.js';
import { hashPassword, verifyPassword } from './password.js';
import { RegisterDto } from './register.dto.js';
import {
  createSecretToken,
  hashSecretToken,
  type NewSecretToken,
} from './secret-token.js';
import { SESSION_VALIDITY_HOURS } from './session.js';

// Une seule réponse pour un lien inconnu, expiré ou déjà utilisé : le front affiche
// un seul message, et la réponse n'apprend rien sur les jetons qui existent.
const INVALID_LINK_MESSAGE = 'Invalid or expired link';

// Une seule réponse pour une adresse inconnue et pour un mot de passe faux.
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';
const UNCONFIRMED_EMAIL_MESSAGE = 'Email address not confirmed';

// Ce que l'API dit d'un compte à son utilisateur : jamais l'empreinte de son mot de passe.
export type UserProfile = {
  name: string;
  email: string;
  interfaceLanguage: InterfaceLanguage;
};

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly frontendUrl: string;
  // L'empreinte d'un mot de passe quelconque, calculée au démarrage avec les réglages de
  // hashPassword : une connexion avec une adresse inconnue la vérifie, pour rien.
  private dummyPasswordHash: string;

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly mailService: MailService,
    configService: ConfigService,
  ) {
    this.frontendUrl = configService.getOrThrow<string>('FRONTEND_URL');
  }

  async onModuleInit(): Promise<void> {
    this.dummyPasswordHash = await hashPassword('mot-de-passe-factice');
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

    const link = this.confirmationLink(
      confirmationToken.value,
      interfaceLanguage,
    );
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

  // Connexion. Ouvre une session et renvoie son jeton, que le controller pose dans un cookie.
  async login(email: string, password: string): Promise<NewSecretToken> {
    const user = await this.usersRepository.findUserByEmail(email);
    if (user === null) {
      // La même vérification que pour un compte, au résultat ignoré : la durée de la
      // réponse ne révèle pas si l'adresse est inscrite.
      await verifyPassword(this.dummyPasswordHash, password);
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }
    const isPasswordValid = await verifyPassword(user.passwordHash, password);
    if (!isPasswordValid) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }
    // Vérifiée après le mot de passe : seul qui le connaît apprend que l'adresse
    // attend sa confirmation.
    if (!user.isConfirmed()) {
      throw new ForbiddenException(UNCONFIRMED_EMAIL_MESSAGE);
    }
    const sessionToken = createSecretToken(SESSION_VALIDITY_HOURS);
    await this.usersRepository.createSession({
      userId: user.id,
      tokenHash: sessionToken.tokenHash,
      creationDate: new Date(),
      expirationDate: sessionToken.expirationDate,
    });
    return sessionToken;
  }

  // Déconnexion : ferme la session du jeton, s'il y en a un.
  async logout(tokenValue: string | null): Promise<void> {
    if (tokenValue === null) {
      return;
    }
    await this.usersRepository.deleteSession(hashSecretToken(tokenValue));
  }

  // L'utilisateur d'une session : son identifiant, ou 401 si le jeton manque,
  // ne correspond à aucune session ou que la session a expiré.
  async authenticate(tokenValue: string | null): Promise<number> {
    if (tokenValue === null) {
      throw new UnauthorizedException();
    }
    const session = await this.usersRepository.findSession(
      hashSecretToken(tokenValue),
    );
    if (session === null || session.isExpired(new Date())) {
      throw new UnauthorizedException();
    }
    return session.userId;
  }

  async currentUser(userId: number): Promise<UserProfile> {
    const user = await this.usersRepository.findUserById(userId);
    // le compte a pu être supprimé depuis la vérification de la session
    if (user === null) {
      throw new UnauthorizedException();
    }
    return {
      name: user.name,
      email: user.email,
      interfaceLanguage: user.interfaceLanguage,
    };
  }

  // Le lien ouvre une page du front, dans la langue du compte, qui transmet le jeton à l'API.
  private confirmationLink(
    tokenValue: string,
    interfaceLanguage: InterfaceLanguage,
  ): string {
    const link = new URL(
      `/${interfaceLanguage}/confirm-email`,
      this.frontendUrl,
    );
    link.searchParams.set('token', tokenValue);
    return link.toString();
  }
}
