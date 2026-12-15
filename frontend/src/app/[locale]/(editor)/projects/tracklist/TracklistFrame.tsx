import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import BackLink from '@/components/BackLink/BackLink';
import ButtonLink from '@/components/Button/ButtonLink';
import Preferences from '@/components/Preferences/Preferences';
import TopBar from '@/components/TopBar/TopBar';
import styles from './tracklist.module.scss';

// L'éditeur compte cinq étapes ; la liste des titres est la première.
const STEP = 1;
const STEP_COUNT = 5;

// Le cadre de l'étape (maquette M05) : la barre du projet, l'en-tête de l'étape et sa
// progression, le contenu, puis le retour à « Mes projets ».
export default function TracklistFrame({
  projectTitle,
  children,
}: Readonly<{ projectTitle: string | null; children: ReactNode }>) {
  const t = useTranslations('Tracklist');

  return (
    <>
      <TopBar>
        <div className={styles.barStart}>
          <BackLink
            href="/projects"
            label={t('backToProjects')}
            arrowSize="large"
          />
          {projectTitle !== null && (
            <p className={styles.projectTitle}>{projectTitle}</p>
          )}
        </div>
        <Preferences />
      </TopBar>
      <main id="main" className={styles.main}>
        <div className={styles.stepHeader}>
          <p className={styles.step}>
            {t('step', { step: STEP, stepCount: STEP_COUNT })}
          </p>
          <h1 className={styles.title}>{t('title')}</h1>
          {/* La progression redit « Étape 1 / 5 » en image : un lecteur d'écran l'ignore. */}
          <div className={styles.progress} aria-hidden="true">
            {Array.from({ length: STEP_COUNT }, (_, index) => (
              <span
                key={index}
                className={
                  index < STEP ? styles.segmentDone : styles.segmentToDo
                }
              />
            ))}
          </div>
        </div>
        <div className={styles.body}>{children}</div>
        <div className={styles.stepNav}>
          <ButtonLink href="/projects" variant="secondary">
            {t('back')}
          </ButtonLink>
        </div>
      </main>
    </>
  );
}
