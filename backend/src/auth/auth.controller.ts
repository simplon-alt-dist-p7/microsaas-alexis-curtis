import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService, type UserProfile } from './auth.service.js';
import { ConfirmEmailDto } from './confirm-email.dto.js';
import { CurrentUserId } from './current-user-id.decorator.js';
import { LoginDto } from './login.dto.js';
import { RegisterDto } from './register.dto.js';
import {
  readSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
} from './session-cookie.js';
import { SessionGuard } from './session.guard.js';

// Les routes du compte : leurs essais sont limités (ThrottlerGuard, réglé dans AppModule) ;
// au-delà, l'API répond 429.
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // 201 sans corps, que l'adresse soit nouvelle ou déjà inscrite
  @Post('register')
  register(@Body() registration: RegisterDto): Promise<void> {
    return this.authService.register(registration);
  }

  // En POST : une messagerie qui ouvre les liens pour les analyser ne doit pas pouvoir
  // consommer le jeton. Le lien ouvre une page du front, qui envoie le jeton ici.
  // 204 sans corps si l'adresse est confirmée ; 400 pour un lien inconnu, expiré ou déjà utilisé.
  @Post('confirm-email')
  @HttpCode(HttpStatus.NO_CONTENT)
  confirmEmail(@Body() confirmation: ConfirmEmailDto): Promise<void> {
    return this.authService.confirmEmail(confirmation.token);
  }

  // 204 sans corps, le jeton de session partant dans le cookie ; 401 pour une adresse
  // inconnue ou un mot de passe faux, 403 pour une adresse pas encore confirmée.
  // passthrough : Nest garde la main sur la réponse, le controller n'y ajoute que le cookie.
  @Post('login')
  @HttpCode(HttpStatus.NO_CONTENT)
  async login(
    @Body() credentials: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const sessionToken = await this.authService.login(
      credentials.email,
      credentials.password,
    );
    response.cookie(SESSION_COOKIE_NAME, sessionToken.value, {
      ...SESSION_COOKIE_OPTIONS,
      expires: sessionToken.expirationDate,
    });
  }

  // 204 sans corps, avec ou sans session : la session est fermée s'il y en a une, et le
  // cookie effacé. Sans guard, pour qu'une session déjà expirée n'empêche pas de vider le cookie.
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.authService.logout(readSessionToken(request));
    // les mêmes options qu'à la pose : sans elles, le navigateur ne retrouve pas le cookie à effacer
    response.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
  }

  // Le compte de l'utilisateur connecté : le front y lit son nom et sa langue. Pas de limite
  // d'essais : le front l'appelle à chaque page, et elle ne vérifie aucun mot de passe.
  @Get('me')
  @SkipThrottle()
  @UseGuards(SessionGuard)
  currentUser(@CurrentUserId() userId: number): Promise<UserProfile> {
    return this.authService.currentUser(userId);
  }
}
