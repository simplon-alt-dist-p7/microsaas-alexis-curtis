import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import BackLink from '@/components/BackLink/BackLink';
import ButtonLink from '@/components/Button/ButtonLink';
import Preferences from '@/components/Preferences/Preferences';
import { Link } from '@/i18n/navigation';
import { EDITOR_STEPS, stepHref, type EditorStepKey } from './editor-steps';
import styles from './EditorFrame.module.scss';
import StepRail from './StepRail';

// Le cadre d'une étape de l'éditeur : la barre du projet, l'en-tête de l'étape et sa
// progression, le contenu, puis « Retour » et « Suivant » (maquettes M05, M06). Sur un grand
// écran (D03, D04), la barre prend « Curtis », le rail des étapes et « Suivant » ; l'en-tête
// et les boutons du bas laissent la place, le rail disant déjà l'étape.
export default function EditorFrame({
  step,
  projectId,
  projectTitle,
  children,
}: Readonly<{
  step: EditorStepKey;
  // null quand l'adresse ne désigne aucun projet : les liens des étapes n'ont alors pas de cible
  projectId: number | null;
  projectTitle: string | null;
  children: ReactNode;
}>) {
  const t = useTranslations('Editor');
  const index = EDITOR_STEPS.findIndex((each) => each.key === step);
  // « Retour » mène à l'étape d'avant, ou à « Mes projets » depuis la première ; « Suivant »
  // mène à l'étape d'après, sauf depuis la dernière.
  const previousPath = index > 0 ? EDITOR_STEPS[index - 1].path : null;
  const nextPath =
    index + 1 < EDITOR_STEPS.length ? EDITOR_STEPS[index + 1].path : null;
  const backHref =
    previousPath !== null && projectId !== null
      ? stepHref(previousPath, projectId)
      : '/projects';
  const nextHref =
    nextPath !== null && projectId !== null
      ? stepHref(nextPath, projectId)
      : null;

  return (
    <>
      {/* Une seule barre pour les deux formats : la flèche sur un téléphone ; « Curtis », le
          rail des étapes et « Suivant » sur un grand écran. Le titre et les préférences
          servent aux deux. */}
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
            {t('home')}
            <span className={styles.visuallyHidden}>, {t('homeTarget')}</span>
          </Link>
          {projectTitle !== null && (
            <p className={styles.projectTitle}>{projectTitle}</p>
          )}
        </div>
        <div className={styles.rail}>
          <StepRail currentStep={step} projectId={projectId} />
        </div>
        <div className={styles.barEnd}>
          <Preferences />
          {nextHref !== null && (
            <span className={styles.desktopOnly}>
              <ButtonLink href={nextHref} variant="primary">
                {t('next')}
              </ButtonLink>
            </span>
          )}
        </div>
      </header>
      <main id="main" className={styles.main}>
        <div className={styles.stepHeader}>
          <p className={styles.step}>
            {t('step', { step: index + 1, stepCount: EDITOR_STEPS.length })}
          </p>
          <h1 className={styles.title}>{t(`steps.${step}`)}</h1>
          {/* La progression redit « Étape n / 5 » en image : un lecteur d'écran l'ignore. */}
          <div className={styles.progress} aria-hidden="true">
            {EDITOR_STEPS.map((each, eachIndex) => (
              <span
                key={each.key}
                className={
                  eachIndex <= index ? styles.segmentDone : styles.segmentToDo
                }
              />
            ))}
          </div>
        </div>
        <div className={styles.body}>{children}</div>
        <div className={styles.stepNav}>
          <ButtonLink href={backHref} variant="secondary">
            {t('back')}
          </ButtonLink>
          {nextHref !== null && (
            <ButtonLink href={nextHref} variant="primary">
              {t('next')}
            </ButtonLink>
          )}
        </div>
      </main>
    </>
  );
}
