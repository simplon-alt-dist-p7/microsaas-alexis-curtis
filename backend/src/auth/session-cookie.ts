import type { CookieOptions, Request } from 'express';

// Le cookie qui porte le jeton de session (ARCHITECTURE § 5).
export const SESSION_COOKIE_NAME = 'session';

// Illisible par le JavaScript de la page (httpOnly), envoyé en HTTPS seulement (secure),
// et pas joint aux requêtes qu'un autre site déclenche, sauf un simple lien suivi (sameSite).
export const SESSION_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
};

// Le jeton de session envoyé par le navigateur ; null s'il n'y en a pas. Le cookie vient de
// l'extérieur : il est vérifié avant d'être cru (cookie-parser peut aussi y lire un objet JSON).
export function readSessionToken(request: Request): string | null {
  const value: unknown = request.cookies[SESSION_COOKIE_NAME];
  if (typeof value !== 'string') {
    return null;
  }
  return value;
}
