import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import '@/styles/globals.scss';

// Les deux polices de la charte. next/font les télécharge au build et le site les sert
// lui-même : aucune requête vers Google pendant la navigation. Chacune est exposée par
// une variable CSS, que lisent les styles de texte (src/styles/_typography.scss).
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Curtis',
  description: "L'éditeur de J-cards et d'étiquettes pour cassette audio.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fr" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
