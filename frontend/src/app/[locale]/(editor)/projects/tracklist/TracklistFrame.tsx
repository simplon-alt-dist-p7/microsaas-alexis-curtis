import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import BackLink from '@/components/BackLink/BackLink';
import ButtonLink from '@/components/Button/ButtonLink';
import Preferences from '@/components/Preferences/Preferences';
import { Link } from '@/i18n/navigation';
import StepRail from '../../StepRail';
import styles from './tracklist.module.scss';

// L'éditeur compte cinq étapes ; la liste des titres est la première.
const STEP = 1;
const STEP_COUNT = 5;

// Le cadre de l'étape : la barre du projet, l'en-tête de l'étape et sa progression, le
// contenu, puis le retour à « Mes projets » (maquette M05). Sur un grand écran (D03), la
// barre prend « Curtis » et le rail des étapes ; l'en-tête et le retour du bas laissent la
// place, le rail disant déjà l'étape.
export default function TracklistFrame({
  projectTitle,
  children,
}: Readonly<{ projectTitle: string | null; children: ReactNode }>) {
  const t = useTranslations('Tracklist');
  const tEditor = useTranslations('Editor');

  return (
    <>
      {/* Une seule barre pour les deux formats : la flèche sur un téléphone ; « Curtis » et
          le rail des étapes sur un grand écran. Le titre et les préférences servent aux deux. */}
      <header className={styles.projectBar}>
        <div className={styles.barStart}>
          <span className={styles.mobileOnly}>
            <BackLink
              href="/projects"
              label={t('backToProjects')}
              arrowSize="large"
            />
          </span>
          <Link href="/projects" className={styles.homeLink}>
            {tEditor('home')}
            <span className={styles.visuallyHidden}>
              , {tEditor('homeTarget')}
            </span>
          </Link>
          {projectTitle !== null && (
            <p className={styles.projectTitle}>{projectTitle}</p>
          )}
        </div>
        <div className={styles.rail}>
          <StepRail currentStep={STEP} />
        </div>
        <Preferences />
      </header>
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
