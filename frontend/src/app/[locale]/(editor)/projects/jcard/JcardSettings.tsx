import { useTranslations } from 'next-intl';
import { useId, useState, type FocusEvent, type KeyboardEvent } from 'react';
import * as z from 'zod';
import OptionRow from '@/components/OptionRow/OptionRow';
import TextAreaField from '@/components/TextAreaField/TextAreaField';
import { Link } from '@/i18n/navigation';
import { ApiError, UNAUTHORIZED } from '@/lib/api';
import { errorsByField, type FieldErrors } from '@/lib/form';
import {
  updateProject,
  type Project,
  type ProjectChanges,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import BackgroundSettings from './BackgroundSettings';
import styles from './jcard.module.scss';
import ShapeSettings from './ShapeSettings';
import TemplateSettings from './TemplateSettings';
import TypeSetSettings from './TypeSetSettings';
import { useFailureMessage } from './useFailureMessage';

// Les longueurs maximales de l'API (UpdateProjectDto) : celle de la base pour le titre
// imprimé, celle d'un texte libre pour les mentions.
const JCARD_TITLE_MAX_LENGTH = 100;
const NOTES_MAX_LENGTH = 500;

type PrintedTexts = { jcardTitle: string; jcardNotes: string };

// Les deux onglets de la colonne (maquettes D04 et D04a) : les réglages de l'objet, et son fond.
const SETTINGS_TABS = ['template', 'background'] as const;

type SettingsTab = (typeof SETTINGS_TABS)[number];

// La colonne « Configuration » de l'étape 2 (maquette D04) : les réglages de l'objet. Chacun
// s'enregistre seul (sauvegarde automatique, DESIGN : aucun bouton « Enregistrer »).
export default function JcardSettings({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const headingId = useId();
  const tabsId = useId();
  const [openTab, setOpenTab] = useState<SettingsTab>('template');

  function tabIdOf(tab: SettingsTab): string {
    return `${tabsId}-tab-${tab}`;
  }

  function panelIdOf(tab: SettingsTab): string {
    return `${tabsId}-panel-${tab}`;
  }

  // Le motif « onglets » de l'APG : les flèches passent d'un onglet à l'autre, Début et Fin vont
  // au premier et au dernier. L'onglet atteint s'ouvre aussitôt et prend le focus.
  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    const index = SETTINGS_TABS.indexOf(openTab);
    const lastIndex = SETTINGS_TABS.length - 1;
    let targetIndex: number;
    if (event.key === 'ArrowRight') {
      targetIndex = index === lastIndex ? 0 : index + 1;
    } else if (event.key === 'ArrowLeft') {
      targetIndex = index === 0 ? lastIndex : index - 1;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = lastIndex;
    } else {
      return;
    }
    event.preventDefault();
    const target = SETTINGS_TABS[targetIndex];
    setOpenTab(target);
    document.getElementById(tabIdOf(target))?.focus();
  }

  return (
    <section aria-labelledby={headingId} className={styles.settings}>
      <h2 id={headingId} className={styles.settingsTitle}>
        {t('settings.title')}
      </h2>
      <div role="tablist" aria-labelledby={headingId} className={styles.tabs}>
        {SETTINGS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={tabIdOf(tab)}
            aria-selected={tab === openTab}
            aria-controls={panelIdOf(tab)}
            // un seul onglet dans l'ordre de tabulation : celui qui est ouvert
            tabIndex={tab === openTab ? 0 : -1}
            onClick={() => setOpenTab(tab)}
            onKeyDown={handleTabKeyDown}
            className={styles.tab}
          >
            {t(`settings.tabs.${tab}`)}
          </button>
        ))}
      </div>
      {/* Les deux panneaux restent dans la page : un enregistrement en cours se termine même
          si l'on change d'onglet. */}
      <div
        role="tabpanel"
        id={panelIdOf('template')}
        aria-labelledby={tabIdOf('template')}
        hidden={openTab !== 'template'}
        className={styles.tabPanel}
      >
        <PrintedTextsForm project={project} />
        <TracklistOptions project={project} />
        <ShapeSettings project={project} />
        <TemplateSettings project={project} />
        <TypeSetSettings project={project} />
      </div>
      <div
        role="tabpanel"
        id={panelIdOf('background')}
        aria-labelledby={tabIdOf('background')}
        hidden={openTab !== 'background'}
        className={styles.tabPanel}
      >
        <BackgroundSettings project={project} />
      </div>
    </section>
  );
}

// Ce qui a changé dans les textes : seuls ces champs partent vers l'API.
function changesOf(project: Project, texts: PrintedTexts): ProjectChanges {
  const changes: ProjectChanges = {};
  if (texts.jcardTitle !== project.jcardTitle) {
    changes.jcardTitle = texts.jcardTitle;
  }
  // un projet sans mentions les a vides dans le champ
  if (texts.jcardNotes !== (project.jcardNotes ?? '')) {
    changes.jcardNotes = texts.jcardNotes;
  }
  return changes;
}

// Le titre imprimé et les mentions, que les blocs liés affichent. Chaque champ s'enregistre
// quand on le quitte, comme à l'étape 1.
function PrintedTextsForm({ project }: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  // « Se connecter » est commun aux étapes de l'éditeur
  const tEditor = useTranslations('Editor');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [savedMessage, setSavedMessage] = useState('');
  const update = useProjectWrite(
    project.id,
    (current, changes: ProjectChanges) =>
      updateProject(project.id, current.version, changes),
  );
  const failureMessage = useFailureMessage(update.error);
  // Les règles de l'API, vérifiées tout de suite, avec les messages de la page.
  const schema = z.object({
    jcardTitle: z
      .string()
      .trim()
      .min(1, t('errors.jcardTitleRequired'))
      .max(JCARD_TITLE_MAX_LENGTH, t('errors.jcardTitleTooLong')),
    jcardNotes: z
      .string()
      .trim()
      .max(NOTES_MAX_LENGTH, t('errors.jcardNotesTooLong')),
  });

  // Un champ quitté : la saisie est vérifiée, puis seuls les textes changés partent.
  function handleBlur(event: FocusEvent<HTMLFormElement>): void {
    const result = schema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!result.success) {
      setFieldErrors(errorsByField(result.error));
      return;
    }
    setFieldErrors({});
    const changes = changesOf(project, result.data);
    if (Object.keys(changes).length === 0) {
      return;
    }
    setSavedMessage('');
    update.mutate(changes, {
      onSuccess: () => setSavedMessage(t('settings.saved')),
    });
  }

  const isUnauthorized =
    update.error instanceof ApiError && update.error.status === UNAUTHORIZED;

  return (
    // noValidate : les messages viennent de la vérification ci-dessus, dans la langue de la
    // page. Le formulaire n'a pas de bouton d'envoi : chaque champ s'enregistre seul.
    <form className={styles.printedTexts} onBlur={handleBlur} noValidate>
      <div className={styles.settingsFields}>
        <TextAreaField
          label={t('settings.jcardTitle')}
          name="jcardTitle"
          rows={2}
          required
          hint={t('settings.jcardTitleHint')}
          defaultValue={project.jcardTitle}
          error={fieldErrors.jcardTitle}
        />
        <TextAreaField
          label={t('settings.jcardNotes')}
          name="jcardNotes"
          rows={3}
          required={false}
          defaultValue={project.jcardNotes ?? ''}
          error={fieldErrors.jcardNotes}
        />
      </div>
      {/* Présents dès l'affichage, vides : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
      {isUnauthorized && (
        <Link href="/login" className={styles.settingsLink}>
          {tEditor('signIn')}
        </Link>
      )}
      <p role="status" className={styles.settingsStatus}>
        {savedMessage}
      </p>
    </form>
  );
}

// Les options de toutes les listes des titres du projet (RG-10), enregistrées dès qu'on les
// coche. Chacune a son écriture : sa case montre le choix de l'utilisateur pendant que l'API
// l'enregistre, puis la valeur que l'API a gardée.
function TracklistOptions({ project }: Readonly<{ project: Project }>) {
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
