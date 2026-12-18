import { useTranslations } from 'next-intl';
import OptionRow from '@/components/OptionRow/OptionRow';
import { updateProject, type Project } from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import { useFailureMessage } from './useFailureMessage';

// Les options de toutes les listes des titres du projet (RG-10), enregistrées dès qu'on les
// coche. Chacune a son écriture : sa case montre le choix de l'utilisateur pendant que l'API
// l'enregistre, puis la valeur que l'API a gardée.
export default function TracklistOptions({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const numbering = useProjectWrite(
    project.id,
    (current, numberedTracklist: boolean) =>
      updateProject(project.id, current.version, { numberedTracklist }),
  );
  const durations = useProjectWrite(
    project.id,
    (current, showDurations: boolean) =>
      updateProject(project.id, current.version, { showDurations }),
  );
  const failureMessage = useFailureMessage(numbering.error ?? durations.error);

  return (
    <fieldset className={styles.settingsGroup}>
      <legend className={styles.settingsLabel}>
        {t('settings.tracklistOptions')}
      </legend>
      <div className={styles.optionRows}>
        <OptionRow
          label={t('settings.numberedTracklist')}
          checked={
            numbering.isPending
              ? numbering.variables
              : project.numberedTracklist
          }
          onChange={(checked) => numbering.mutate(checked)}
        />
        <OptionRow
          label={t('settings.showDurations')}
          checked={
            durations.isPending ? durations.variables : project.showDurations
          }
          onChange={(checked) => durations.mutate(checked)}
        />
      </div>
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </fieldset>
  );
}
