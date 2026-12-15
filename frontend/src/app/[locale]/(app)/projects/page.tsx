import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import Preferences from '@/components/Preferences/Preferences';
import TopBar from '@/components/TopBar/TopBar';
import Projects from './Projects';
import styles from './projects.module.scss';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Projects');

  return { title: t('title') };
}

// La page est générée au build ; la liste, propre à chaque utilisateur, se lit dans le
// navigateur (composant Projects).
export default function ProjectsPage() {
  const t = useTranslations('Projects');

  return (
    <>
      {/* Sur un téléphone, le titre est dans la barre du haut ; sur un grand écran, en tête
          du contenu (composant Projects). */}
      <div className={styles.mobileBar}>
        <TopBar>
          <h1 className={styles.barTitle}>{t('title')}</h1>
          <Preferences />
        </TopBar>
      </div>
      <Projects />
    </>
  );
}
