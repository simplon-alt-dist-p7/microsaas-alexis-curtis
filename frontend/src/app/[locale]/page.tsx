import { useTranslations } from 'next-intl';

export default function HomePage() {
  const t = useTranslations('HomePage');

  return (
    // id="main" : la cible du lien d'évitement
    <main id="main">
      <h1>{t('title')}</h1>
      <p>{t('tagline')}</p>
    </main>
  );
}
