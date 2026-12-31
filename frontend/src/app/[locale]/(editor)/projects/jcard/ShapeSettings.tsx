import { useFormatter, useTranslations } from 'next-intl';
import { useId } from 'react';
import ChoiceCards from '@/components/ChoiceCards/ChoiceCards';
import {
  FLAP_TYPES,
  INSERT_TYPES,
  PANEL_COUNTS,
  updateProject,
  type FlapType,
  type InsertType,
  type PanelCount,
  type Project,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import { FLAP_LENGTHS_MM, jcardLengthMm } from './jcard-shape';
import styles from './jcard.module.scss';
import { useFailureMessage } from './useFailureMessage';

// La forme de la J-card (maquette D04) : son insert, son rabat et son nombre de volets. Chaque
// choix s'enregistre aussitôt, et l'aperçu se redessine à la nouvelle cote.
export default function ShapeSettings({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const format = useFormatter();
  const flapHintId = useId();
  const insertWrite = useProjectWrite(
    project.id,
    (current, insertType: InsertType) =>
      updateProject(project.id, current.version, { insertType }),
  );
  const flapWrite = useProjectWrite(project.id, (current, flapType: FlapType) =>
    updateProject(project.id, current.version, { flapType }),
  );
  const panelsWrite = useProjectWrite(
    project.id,
    (current, panelCount: PanelCount) =>
      updateProject(project.id, current.version, { panelCount }),
  );
  const failureMessage = useFailureMessage(
    insertWrite.error ?? flapWrite.error ?? panelsWrite.error,
  );
  // Chaque choix se montre dès le clic, pendant que l'API l'enregistre.
  const insertType = insertWrite.isPending
    ? insertWrite.variables
    : project.insertType;
  const flapType = flapWrite.isPending ? flapWrite.variables : project.flapType;
  const panelCount = panelsWrite.isPending
    ? panelsWrite.variables
    : project.panelCount;
  // Une U-card n'a pas de rabat : son dos plein le remplace.
  const hasFlap = insertType === 'jcard';
  let flapHint = '';
  if (!hasFlap) {
    flapHint = t('settings.noFlapHint');
  } else if (flapType === 'short') {
    flapHint = t('settings.shortFlapHint');
  }

  // Une longueur en millimètres, au dixième, dans la langue de la page.
  function millimetres(lengthMm: number): string {
    return t('settings.lengthMm', {
      length: format.number(lengthMm, { maximumFractionDigits: 1 }),
    });
  }

  return (
    <>
      <fieldset className={styles.settingsGroup}>
        <legend className={styles.settingsLabel}>
          {t('settings.insertType')}
        </legend>
        <ChoiceCards
          name="insertType"
          choices={INSERT_TYPES.map((type) => ({
            value: type,
            name: t(`settings.insertTypes.${type}.name`),
            detail: t(`settings.insertTypes.${type}.detail`),
          }))}
          checkedValue={insertType}
          onChange={(type) => insertWrite.mutate(type)}
          variant="settings"
        />
        {/* L'avertissement relève de l'interface (RG-07) : il s'affiche au choix de la U-card. */}
        {insertType === 'ucard' && (
          <p className={styles.settingsHint}>{t('settings.ucardHint')}</p>
        )}
      </fieldset>
      <fieldset
        className={styles.settingsGroup}
        disabled={!hasFlap}
        aria-describedby={flapHint === '' ? undefined : flapHintId}
      >
        <legend className={styles.settingsLabel}>
          {t('settings.flapType')}
        </legend>
        <ChoiceCards
          name="flapType"
          choices={FLAP_TYPES.map((type) => ({
            value: type,
            name: t(`settings.flapTypes.${type}`),
            detail: millimetres(FLAP_LENGTHS_MM[type]),
          }))}
          checkedValue={flapType}
          onChange={(type) => flapWrite.mutate(type)}
          variant="settings"
        />
        {flapHint !== '' && (
          <p id={flapHintId} className={styles.settingsHint}>
            {flapHint}
          </p>
        )}
      </fieldset>
      <fieldset className={styles.settingsGroup}>
        <legend className={styles.settingsLabel}>
          {t('settings.panelCount')}
        </legend>
        <ChoiceCards
          name="panelCount"
          choices={PANEL_COUNTS.map((count) => ({
            value: count,
            name: t('settings.panels', { count }),
            // la longueur dépliée, avec l'insert et le rabat choisis
            detail: millimetres(
              jcardLengthMm({ insertType, flapType, panelCount: count }),
            ),
          }))}
          checkedValue={panelCount}
          onChange={(count) => panelsWrite.mutate(count)}
          variant="settings"
        />
      </fieldset>
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </>
  );
}
