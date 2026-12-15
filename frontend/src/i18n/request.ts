import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { notFound } from 'next/navigation';
import * as rootParams from 'next/root-params';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';
import { routing } from './routing';

const messagesByLocale = { fr, en };

// Langue et messages de chaque rendu côté serveur. next-intl lit ce fichier
// grâce à son plugin (next.config.ts).
export default getRequestConfig(async ({ locale: requestedLocale }) => {
  // La langue demandée par l'appel (getTranslations({ locale: 'en' })), sinon celle
  // de l'adresse : /fr ou /en.
  const locale = requestedLocale ?? (await rootParams.locale());

  // Une langue que Curtis ne propose pas mène à la page introuvable.
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return { locale, messages: messagesByLocale[locale] };
});
