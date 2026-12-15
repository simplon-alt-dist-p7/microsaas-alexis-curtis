import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Inter, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import SkipLink from '@/components/SkipLink/SkipLink';
import { routing } from '@/i18n/routing';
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
    title: t('title'),
    description: t('description'),
  };
}

export default async function LocaleLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // lang suit la langue de la page : un lecteur d'écran y choisit sa voix.
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <SkipLink />
        {children}
      </body>
    </html>
  );
}
