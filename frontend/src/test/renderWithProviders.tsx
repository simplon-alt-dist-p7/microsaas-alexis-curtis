import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import { NextIntlClientProvider, type Locale } from 'next-intl';
import type { ReactNode } from 'react';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

const messagesByLocale = { fr, en };

// Un client neuf, qui ne relance pas une lecture en échec : un test qui simule une panne
// a sa réponse tout de suite (documentation de TanStack Query, « Testing »).
function testQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

// Affiche un composant comme dans l'application : avec les messages de la langue choisie,
// et un client de requêtes neuf, pour que deux tests ne partagent rien.
export function renderWithProviders(
  ui: ReactNode,
  locale: Locale = 'fr',
): RenderResult {
  return render(
    <NextIntlClientProvider locale={locale} messages={messagesByLocale[locale]}>
      <QueryClientProvider client={testQueryClient()}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
}
