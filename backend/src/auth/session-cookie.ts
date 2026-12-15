import type { CookieOptions } from 'express';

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
