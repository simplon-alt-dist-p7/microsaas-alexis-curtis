import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { EDITOR_STEPS, stepHref, type EditorStepKey } from './editor-steps';
import styles from './StepRail.module.scss';

// Le rail des étapes, dans la barre du projet sur un grand écran (maquette : StepRail).
// L'étape en cours porte aria-current="step". Une autre étape dont l'écran existe est un lien ;
// les étapes à venir restent du texte.
export default function StepRail({
  currentStep,
  projectId,
}: Readonly<{ currentStep: EditorStepKey; projectId: number | null }>) {
  const t = useTranslations('Editor');

  return (
    <nav aria-label={t('stepsLabel')}>
      <ol className={styles.steps}>
        {EDITOR_STEPS.map((step, index) => {
          const isCurrent = step.key === currentStep;
          const label = (
            <>
              <span className={styles.number}>
                {String(index + 1).padStart(2, '0')}
              </span>{' '}
              {t(`steps.${step.key}`)}
            </>
          );
          return (
            <li
              key={step.key}
              aria-current={isCurrent ? 'step' : undefined}
              className={styles.step}
            >
              {!isCurrent && step.path !== null && projectId !== null ? (
                <Link
                  href={stepHref(step.path, projectId)}
                  className={styles.stepLink}
                >
                  {label}
                </Link>
              ) : (
                label
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
