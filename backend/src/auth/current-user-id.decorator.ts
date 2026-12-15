import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

// Une requête admise par le SessionGuard : il y a laissé l'identifiant de l'utilisateur.
export type AuthenticatedRequest = Request & { userId: number };

// L'identifiant de l'utilisateur connecté, dans une route protégée par le SessionGuard.
export const CurrentUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): number => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.userId;
  },
);
