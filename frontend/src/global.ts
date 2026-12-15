import { routing } from '@/i18n/routing';
import messages from '../messages/fr.json';

// Types de next-intl : TypeScript refuse une langue ou une clé de message inconnue
// (t('slogan') au lieu de t('tagline')). Les messages français, ceux de la langue
// par défaut, servent de référence.
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
