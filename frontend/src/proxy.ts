import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

// Avant chaque page : une adresse sans langue (« / ») mène à celle du navigateur,
// /fr ou /en.
export default createMiddleware(routing);

export const config = {
  // Toutes les adresses, sauf les appels à l'API (relayés vers le back), les fichiers
  // internes de Next.js et de Vercel, et les fichiers (adresses avec un point).
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
