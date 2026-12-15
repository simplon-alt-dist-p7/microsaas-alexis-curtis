import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthenticatedRequest } from './current-user-id.decorator.js';
import { readSessionToken } from './session-cookie.js';

// Protège une route : une requête passe si son cookie porte une session valable, sinon
// l'API répond 401. L'identifiant de l'utilisateur reste sur la requête, pour la route.
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.userId = await this.authService.authenticate(
      readSessionToken(request),
    );
    return true;
  }
}
