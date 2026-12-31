import { useTranslations } from 'next-intl';
import styles from './StepRail.module.scss';

// Les cinq étapes de l'éditeur, dans l'ordre (DESIGN § 2).
const STEPS = ['tracklist', 'jcard', 'sideA', 'sideB', 'export'] as const;

// Le rail des étapes, dans la barre du projet sur un grand écran (maquette : StepRail).
// L'étape en cours porte aria-current="step" ; les étapes dont l'écran n'existe pas encore
// restent du texte, pas des liens.
export default function StepRail({
  currentStep,
}: Readonly<{ currentStep: number }>) {
  const t = useTranslations('Editor');

  return (
    <nav aria-label={t('stepsLabel')}>
      <ol className={styles.steps}>
        {STEPS.map((step, index) => (
          <li
            key={step}
            aria-current={index + 1 === currentStep ? 'step' : undefined}
            className={styles.step}
          >
            <span className={styles.number}>
              {String(index + 1).padStart(2, '0')}
            </span>{' '}
            {t(`steps.${step}`)}
          </li>
        ))}
      </ol>
    </nav>
  );
}
