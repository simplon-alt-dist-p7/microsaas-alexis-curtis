import { useTranslations } from 'next-intl';
import { updateProject, type Palette, type Project } from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import { BACKGROUND_PALETTES } from './palettes';
import { useFailureMessage } from './useFailureMessage';

// La couleur de fond de la J-card, parmi les cinq de la maquette (D04a). Chaque pastille pose
// sa palette entière : le texte et l'accent restent lisibles sur le fond choisi.
export default function BackgroundSettings({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const write = useProjectWrite(project.id, (current, colors: Palette) =>
    updateProject(project.id, current.version, { colors }),
  );
  const failureMessage = useFailureMessage(write.error);
  // Le choix se montre dès le clic, pendant que l'API l'enregistre.
  const background = write.isPending
    ? write.variables.primary
    : project.colors.primary;

  return (
    <fieldset className={styles.settingsGroup}>
      <legend className={styles.settingsLabel}>
        {t('settings.backgroundColor')}
      </legend>
      {/* De vrais boutons radio, cachés sous leur pastille : le clavier passe d'une couleur à
          l'autre avec les flèches, et chacune s'annonce par son nom. */}
      <div className={styles.swatches}>
        {BACKGROUND_PALETTES.map(({ name, colors }) => (
          <label
            key={name}
            className={styles.swatch}
            // la pastille montre le fond, et sa coche la couleur du texte qui s'y lit
            style={{ backgroundColor: colors.primary, color: colors.secondary }}
          >
            <input
              type="radio"
              name="backgroundColor"
              value={colors.primary}
              checked={colors.primary === background}
              onChange={() => write.mutate(colors)}
              className={styles.radio}
            />
            <span className={styles.swatchName}>
              {t(`settings.backgrounds.${name}`)}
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
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </fieldset>
  );
}
