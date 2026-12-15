import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { Inter, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import SkipLink from '@/components/SkipLink/SkipLink';
import { routing } from '@/i18n/routing';
import { THEME_SCRIPT } from '@/lib/theme';
import QueryProvider from './query-provider';
import '@/styles/globals.scss';

// Les deux polices de la charte. next/font les télécharge au build et le site les sert
// lui-même : aucune requête vers Google pendant la navigation. Chacune est exposée par
// une variable CSS, que lisent les styles de texte (src/styles/_typography.scss).
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
});

// Une page par langue, générée au build : les pages publiques sont statiques.
export function generateStaticParams(): { locale: string }[] {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Metadata');

  return {
    // Le titre de chaque page, suivi de « · Curtis » ; l'accueil n'a que « Curtis ».
    title: { template: t('titleTemplate'), default: t('title') },
    description: t('description'),
  };
}

export default async function LocaleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // lang suit la langue de la page : un lecteur d'écran y choisit sa voix.
  const locale = await getLocale();

  // suppressHydrationWarning : le script du thème ajoute data-theme à <html> avant que
  // React ne prenne la page en main ; React ne doit pas y voir une erreur.
  return (
    <html
      lang={locale}
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Le thème choisi sur cet appareil, appliqué avant le premier affichage
            (src/lib/theme.ts). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <SkipLink />
        {/* Les composants rendus dans le navigateur reçoivent les messages de la langue,
            et le client de requêtes qui appelle l'API. */}
        <NextIntlClientProvider>
          <QueryProvider>{children}</QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
