import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { ConfirmEmailDto } from './confirm-email.dto.js';
import { RegisterDto } from './register.dto.js';

@Controller('auth')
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
}
