import { useTranslations } from 'next-intl';
import ChoiceCards from '@/components/ChoiceCards/ChoiceCards';
import {
  TYPE_SETS,
  updateProject,
  type Project,
  type TypeSet,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import { useFailureMessage } from './useFailureMessage';

// Le jeu typographique de tout le projet, parmi les trois de Curtis (maquette D04, SPECS § 2.2).
// Le choix s'enregistre aussitôt, et la J-card se redessine dans les polices du jeu.
export default function TypeSetSettings({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const write = useProjectWrite(project.id, (current, typeSet: TypeSet) =>
    updateProject(project.id, current.version, { typeSet }),
  );
  const failureMessage = useFailureMessage(write.error);
  // Le choix se montre dès le clic, pendant que l'API l'enregistre.
  const typeSet = write.isPending ? write.variables : project.typeSet;

  return (
    <fieldset className={styles.settingsGroup}>
      <legend className={styles.settingsLabel}>{t('settings.typeSet')}</legend>
      <ChoiceCards
        name="typeSet"
        choices={TYPE_SETS.map((each) => ({
          value: each,
          name: t(`settings.typeSets.${each}`),
        }))}
        checkedValue={typeSet}
        onChange={(each) => write.mutate(each)}
        variant="settings"
      />
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </fieldset>
  );
}
