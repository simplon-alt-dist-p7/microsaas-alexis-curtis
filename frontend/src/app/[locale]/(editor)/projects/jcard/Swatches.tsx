import { useTranslations } from 'next-intl';
import type { Palette } from '../../project';
import styles from './jcard.module.scss';
import { BACKGROUND_PALETTES } from './palettes';

type SwatchesProps = {
  // le nom du groupe de boutons radio
  name: string;
  // la couleur de fond choisie
  checkedColor: string;
  // la palette entière de la pastille choisie
  onChange: (palette: Palette) => void;
};

// Les cinq couleurs de fond de la maquette (D04a), en pastilles. De vrais boutons radio, cachés
// sous leur pastille : le clavier passe d'une couleur à l'autre avec les flèches, et chacune
// s'annonce par son nom.
export default function Swatches({
  name,
  checkedColor,
  onChange,
}: Readonly<SwatchesProps>) {
  const t = useTranslations('Jcard');

  return (
    <div className={styles.swatches}>
      {BACKGROUND_PALETTES.map((palette) => (
        <label
          key={palette.name}
          className={styles.swatch}
          // la pastille montre le fond, et sa coche la couleur du texte qui s'y lit
          style={{
            backgroundColor: palette.colors.primary,
            color: palette.colors.secondary,
          }}
        >
          <input
            type="radio"
            name={name}
            value={palette.colors.primary}
            checked={palette.colors.primary === checkedColor}
            onChange={() => onChange(palette.colors)}
            className={styles.radio}
          />
          <span className={styles.swatchName}>
            {t(`settings.backgrounds.${palette.name}`)}
          </span>
          {/* la pastille choisie le dit par une coche, pas seulement par son bord */}
          <svg
            viewBox="0 0 10 7"
            aria-hidden="true"
            className={styles.swatchCheck}
          >
            <path d="M1 3.5 3.8 6 9 1" />
          </svg>
        </label>
      ))}
    </div>
  );
}
