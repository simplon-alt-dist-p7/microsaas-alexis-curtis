import { useFormatter, useTranslations } from 'next-intl';
import { useId } from 'react';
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

// La forme de la J-card (maquette D04) : son insert, son rabat et son nombre de volets. Des
// boutons radio, comme le veut un choix unique : le clavier passe d'une valeur à l'autre avec
// les flèches. Chaque choix s'enregistre aussitôt, et l'aperçu se redessine à la nouvelle cote.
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
        <div className={styles.choices}>
          {INSERT_TYPES.map((type) => (
            <label key={type} className={styles.choice}>
              <input
                type="radio"
                name="insertType"
                value={type}
                checked={type === insertType}
                onChange={() => insertWrite.mutate(type)}
                className={styles.radio}
              />
              <span className={styles.choiceName}>
                {t(`settings.insertTypes.${type}.name`)}
              </span>{' '}
              <span className={styles.choiceDetail}>
                {t(`settings.insertTypes.${type}.detail`)}
              </span>
            </label>
          ))}
        </div>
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
        <div className={styles.choices}>
          {FLAP_TYPES.map((type) => (
            <label key={type} className={styles.choice}>
              <input
                type="radio"
                name="flapType"
                value={type}
                checked={type === flapType}
                onChange={() => flapWrite.mutate(type)}
                className={styles.radio}
              />
              <span className={styles.choiceName}>
                {t(`settings.flapTypes.${type}`)}
              </span>{' '}
              <span className={styles.choiceDetail}>
                {millimetres(FLAP_LENGTHS_MM[type])}
              </span>
            </label>
          ))}
        </div>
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
        <div className={styles.choices}>
          {PANEL_COUNTS.map((count) => (
            <label key={count} className={styles.choice}>
              <input
                type="radio"
                name="panelCount"
                value={count}
                checked={count === panelCount}
                onChange={() => panelsWrite.mutate(count)}
                className={styles.radio}
              />
              <span className={styles.choiceName}>
                {t('settings.panels', { count })}
              </span>{' '}
              {/* la longueur dépliée, avec l'insert et le rabat choisis */}
              <span className={styles.choiceDetail}>
                {millimetres(
                  jcardLengthMm({ insertType, flapType, panelCount: count }),
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </>
  );
}
