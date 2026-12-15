import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import { NextIntlClientProvider, type Locale } from 'next-intl';
import type { ReactNode } from 'react';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

const messagesByLocale = { fr, en };

// Affiche un composant comme dans l'application : avec les messages de la langue choisie,
// et un client de requêtes neuf, pour que deux tests ne partagent rien.
export function renderWithProviders(
  ui: ReactNode,
  locale: Locale = 'fr',
): RenderResult {
  return render(
    <NextIntlClientProvider locale={locale} messages={messagesByLocale[locale]}>
      <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
}
