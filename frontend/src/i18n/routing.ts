import { defineRouting } from 'next-intl/routing';

// Les langues de Curtis. Chaque adresse commence par la sienne (/fr/…, /en/…) ;
// un navigateur réglé dans une autre langue reçoit le français.
export const routing = defineRouting({
  locales: ['fr', 'en'],
  defaultLocale: 'fr',
});
