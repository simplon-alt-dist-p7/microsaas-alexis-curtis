import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import BackLink from '@/components/BackLink/BackLink';
import Preferences from '@/components/Preferences/Preferences';
import TopBar from '@/components/TopBar/TopBar';
import NewProjectForm from './NewProjectForm';
import styles from './new-project.module.scss';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('NewProject');

  return { title: t('title') };
}

export default function NewProjectPage() {
  const t = useTranslations('NewProject');

  return (
    <>
      {/* Sur un téléphone, le retour et le titre sont dans la barre du haut (M04) ; sur un
          grand écran, la colonne de navigation et le titre du contenu les remplacent. */}
      <div className={styles.mobileBar}>
        <TopBar>
          <div className={styles.barStart}>
            <BackLink href="/projects" label={t('back')} />
            <h1 className={styles.barTitle}>{t('title')}</h1>
          </div>
          <Preferences />
        </TopBar>
      </div>
      <NewProjectForm />
    </>
  );
}
