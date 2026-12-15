import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

// Les méthodes qui ne font que lire : une requête forgée n'y gagne rien.
const READ_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// Requêtes forgées (CSRF, ARCHITECTURE § 5) : une écriture n'est acceptée que si son en-tête
// Origin est celui du front, que le navigateur envoie sur toute écriture. SameSite=Lax ne suffit
// pas seul : un autre sous-domaine de ondes.dev est du « même site » que le front. Sinon, 403.
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly frontendOrigin: string;

  constructor(configService: ConfigService) {
    // l'origine seule (schéma, hôte, port), comme le navigateur l'écrit dans l'en-tête
    this.frontendOrigin = new URL(
      configService.getOrThrow<string>('FRONTEND_URL'),
    ).origin;
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (READ_METHODS.includes(request.method)) {
      return true;
    }
    return request.headers.origin === this.frontendOrigin;
  }
}
