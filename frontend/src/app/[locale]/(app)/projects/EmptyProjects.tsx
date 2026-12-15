import { useTranslations } from 'next-intl';
import ButtonLink from '@/components/Button/ButtonLink';
import styles from './projects.module.scss';

// Les cotes de la J-card (mm) : 104 de haut, pliée à 65 et à 77,5 du haut.
const JCARD_HEIGHT_MM = 104;
const FOLD_POSITIONS_MM = [65, 77.5];

// Le dessin de la maquette (M03a) : 223 × 229 px, aux proportions de la J-card
// (101,5 × 104 mm). Tracé en pixels, ses tirets gardent leurs 6 px.
const DRAWING_WIDTH_PX = 223;
const DRAWING_HEIGHT_PX = 229;

// Aucun projet encore : une J-card vierge, avec ses plis, et de quoi commencer.
export default function EmptyProjects() {
  const t = useTranslations('Projects');

  return (
    <div className={styles.empty}>
      {/* Le dessin est décoratif : le texte qui suit dit tout. */}
      <div className={styles.blankCard} aria-hidden="true">
        <svg
          className={styles.blankCardOutline}
          viewBox={`0 0 ${DRAWING_WIDTH_PX} ${DRAWING_HEIGHT_PX}`}
        >
          {/* décalé d'un demi-pixel : un trait de 1 px tombe net sur les pixels */}
          <rect
            x="0.5"
            y="0.5"
            width={DRAWING_WIDTH_PX - 1}
            height={DRAWING_HEIGHT_PX - 1}
          />
          {FOLD_POSITIONS_MM.map((foldMm) => {
            const y = (foldMm / JCARD_HEIGHT_MM) * DRAWING_HEIGHT_PX;
            return (
              <line key={foldMm} x1="0" y1={y} x2={DRAWING_WIDTH_PX} y2={y} />
            );
          })}
        </svg>
        <span className={styles.blankCardSize}>{t('jcardSize')}</span>
      </div>
      <p className={styles.emptyTitle}>{t('empty')}</p>
      <ButtonLink href="/projects/new" variant="primary">
        {t('newProject')}
      </ButtonLink>
    </div>
  );
}
