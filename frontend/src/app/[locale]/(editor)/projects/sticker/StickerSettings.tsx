import { useFormatter, useTranslations } from 'next-intl';
import { useId } from 'react';
import Button from '@/components/Button/Button';
import ChoiceCards from '@/components/ChoiceCards/ChoiceCards';
import {
  updateSticker,
  WINDOW_SHAPES,
  type ListeningSide,
  type Project,
  type WindowShape,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import jcardStyles from '../jcard/jcard.module.scss';
import Swatches from '../jcard/Swatches';
import TracklistOptions from '../jcard/TracklistOptions';
import { useFailureMessage } from '../jcard/useFailureMessage';
import { STICKER_OUTLINES, stickerOfSide } from './sticker-shape';
import styles from './sticker.module.scss';

type StickerSettingsProps = {
  project: Project;
  side: ListeningSide;
};

// La colonne « Configuration » des étapes 3 et 4 (maquette D05) : la fenêtre et la couleur de fond
// de l'étiquette, propres à chaque face, puis les options des listes, communes au projet. Chaque
// choix s'enregistre aussitôt, et l'aperçu se redessine.
export default function StickerSettings({
  project,
  side,
}: Readonly<StickerSettingsProps>) {
  const t = useTranslations('Sticker');
  const format = useFormatter();
  const headingId = useId();
  const sticker = stickerOfSide(project, side);
  const windowWrite = useProjectWrite(
    project.id,
    (current, windowShape: WindowShape) =>
      updateSticker(project.id, current.version, side, { windowShape }),
  );
  const backgroundWrite = useProjectWrite(
    project.id,
    (current, backgroundColor: string) =>
      updateSticker(project.id, current.version, side, { backgroundColor }),
  );
  const failureMessage = useFailureMessage(
    windowWrite.error ?? backgroundWrite.error,
  );
  // Chaque choix se montre dès le clic, pendant que l'API l'enregistre.
  const windowShape = windowWrite.isPending
    ? windowWrite.variables
    : sticker.windowShape;
  const background = backgroundWrite.isPending
    ? backgroundWrite.variables
    : sticker.backgroundColor;

  return (
    <section aria-labelledby={headingId} className={jcardStyles.settings}>
      <h2 id={headingId} className={jcardStyles.settingsTitle}>
        {t('settings.title')}
      </h2>
      <fieldset className={jcardStyles.settingsGroup}>
        <legend className={jcardStyles.settingsLabel}>
          {t('settings.window')}
        </legend>
        {/* chaque fenêtre a son gabarit : sa taille d'étiquette la distingue aussi */}
        <ChoiceCards
          name="windowShape"
          choices={WINDOW_SHAPES.map((shape) => ({
            value: shape,
            name: t(`settings.windows.${shape}`),
            detail: t('settings.size', {
              width: format.number(STICKER_OUTLINES[shape].widthMm),
              height: format.number(STICKER_OUTLINES[shape].heightMm),
            }),
          }))}
          checkedValue={windowShape}
          onChange={(shape) => windowWrite.mutate(shape)}
          variant="settings"
        />
      </fieldset>
      <fieldset className={jcardStyles.settingsGroup}>
        <legend className={jcardStyles.settingsLabel}>
          {t('settings.backgroundColor')}
        </legend>
        {/* La couleur de fond pose aussi le texte et l'accent qui s'y lisent, comme sur la
            J-card ; seule la couleur de fond s'enregistre. */}
        <Swatches
          name="stickerBackground"
          checkedColor={background}
          onChange={(colors) => backgroundWrite.mutate(colors.primary)}
        />
        {/* une recopie de la couleur de la J-card, sans lien : la J-card peut ensuite changer
            seule (RG-22) */}
        <div className={styles.sameAsJcard}>
          <Button
            variant="secondary"
            onClick={() => backgroundWrite.mutate(project.colors.primary)}
          >
            {t('settings.sameAsJcard')}
          </Button>
        </div>
      </fieldset>
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={jcardStyles.settingsAlert}>
        {failureMessage}
      </p>
      <TracklistOptions project={project} />
    </section>
  );
}
