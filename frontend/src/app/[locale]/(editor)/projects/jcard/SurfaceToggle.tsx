import { useTranslations } from 'next-intl';
import type { Surface } from '../../project';
import styles from './jcard.module.scss';

export type JcardSurface = Extract<Surface, 'jcard_front' | 'jcard_back'>;

const JCARD_SURFACES: JcardSurface[] = ['jcard_front', 'jcard_back'];

type SurfaceToggleProps = {
  surface: JcardSurface;
  onChange: (surface: JcardSurface) => void;
};

// La bascule « Recto | Verso » au-dessus de la J-card (maquette D04) : un choix unique, donc des
// boutons radio, que le clavier parcourt avec les flèches. Le recto et le verso se composent
// séparément.
export default function SurfaceToggle({
  surface,
  onChange,
}: Readonly<SurfaceToggleProps>) {
  const t = useTranslations('Jcard');

  return (
    <fieldset className={styles.surfaceToggle}>
      <legend className={styles.visuallyHidden}>{t('surface.legend')}</legend>
      {JCARD_SURFACES.map((each) => (
        <label key={each} className={styles.surfaceChoice}>
          <input
            type="radio"
            name="surface"
            value={each}
            checked={each === surface}
            onChange={() => onChange(each)}
            className={styles.radio}
          />
          {t(`surface.${each}`)}
        </label>
      ))}
    </fieldset>
  );
}
