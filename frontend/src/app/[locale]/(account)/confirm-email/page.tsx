import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import ConfirmEmail from './ConfirmEmail';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ConfirmEmail');

  return { title: t('metaTitle') };
}

export default function ConfirmEmailPage() {
  return (
    // Le jeton est dans l'adresse (?token=…), que seul le navigateur connaît : cette partie
    // se rend dans le navigateur, et le reste de la page est généré au build.
    <Suspense>
      <ConfirmEmail />
    </Suspense>
  );
}
