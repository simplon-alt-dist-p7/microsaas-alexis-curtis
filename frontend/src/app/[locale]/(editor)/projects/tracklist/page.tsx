import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import Tracklist from './Tracklist';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Editor');

  return { title: t('steps.tracklist') };
}

export default function TracklistPage() {
  return (
    // Le projet est dans l'adresse (?id=…), que seul le navigateur connaît : l'étape se rend
    // dans le navigateur, et la page est générée au build, une fois par langue.
    <Suspense>
      <Tracklist />
    </Suspense>
  );
}
