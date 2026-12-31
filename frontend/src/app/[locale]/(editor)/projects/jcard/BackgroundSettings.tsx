import { useTranslations } from 'next-intl';
import { updateProject, type Palette, type Project } from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import Swatches from './Swatches';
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
      <Swatches
        name="backgroundColor"
        checkedColor={background}
        onChange={(colors) => write.mutate(colors)}
      />
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </fieldset>
  );
}
