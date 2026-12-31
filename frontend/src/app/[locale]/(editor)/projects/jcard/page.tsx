import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import Jcard from './Jcard';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Editor');

  return { title: t('steps.jcard') };
}

export default function JcardPage() {
  return (
    // Le projet est dans l'adresse (?id=…), que seul le navigateur connaît : l'étape se rend
    // dans le navigateur, et la page est générée au build, une fois par langue.
    <Suspense>
      <Jcard />
    </Suspense>
  );
}
