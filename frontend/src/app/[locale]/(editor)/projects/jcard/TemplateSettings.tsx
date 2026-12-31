import { useTranslations } from 'next-intl';
import { useId, useRef, useState, type MouseEvent } from 'react';
import Button from '@/components/Button/Button';
import {
  startFromTemplate,
  TEMPLATE_NAMES,
  type Project,
  type TemplateName,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import { TEMPLATE_PALETTES } from './palettes';
import { useFailureMessage } from './useFailureMessage';

// « Repartir d'un modèle » (maquette D04) : une vignette par modèle, à ses couleurs. Repartir
// remplace toute la composition de la J-card : une fenêtre modale le demande d'abord.
export default function TemplateSettings({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const titleId = useId();
  const textId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [chosenTemplate, setChosenTemplate] = useState<TemplateName>('dark');
  const restart = useProjectWrite(
    project.id,
    (current, template: TemplateName) =>
      startFromTemplate(project.id, current.version, template),
  );
  const failureMessage = useFailureMessage(restart.error);

  // La fenêtre s'ouvre dans le gestionnaire du clic, là où l'action a lieu ; le navigateur y
  // pose le focus, sur « Annuler », et le rend à la vignette quand elle se ferme.
  function askConfirmation(template: TemplateName): void {
    setChosenTemplate(template);
    // le message d'un échec précédent ne vaut pas pour ce nouveau choix
    restart.reset();
    dialogRef.current?.showModal();
  }

  function applyTemplate(): void {
    restart.mutate(chosenTemplate, {
      onSuccess: () => dialogRef.current?.close(),
    });
  }

  // Un toucher sur le voile ferme la fenêtre, comme « Annuler » : le clic vise alors la fenêtre
  // elle-même, et non son contenu, qui la remplit.
  function closeOnBackdropClick(event: MouseEvent<HTMLDialogElement>): void {
    if (event.target === event.currentTarget) {
      event.currentTarget.close();
    }
  }

  return (
    <>
      <fieldset className={styles.settingsGroup}>
        <legend className={styles.settingsLabel}>
          {t('settings.restart.title')}
        </legend>
        <div className={styles.templates}>
          {TEMPLATE_NAMES.map((template) => {
            const colors = TEMPLATE_PALETTES[template];
            return (
              <button
                key={template}
                type="button"
                onClick={() => askConfirmation(template)}
                className={styles.template}
                // la vignette montre la palette du modèle : son fond, son texte et son accent
                style={{
                  backgroundColor: colors.primary,
                  color: colors.secondary,
                }}
              >
                <span
                  className={styles.templateAccent}
                  style={{ backgroundColor: colors.accent }}
                />
                {t(`settings.templates.${template}`)}
              </button>
            );
          })}
        </div>
      </fieldset>
      {/* Une fenêtre d'alerte (motif « alertdialog » de l'APG) : un lecteur d'écran lit son titre et
          son message dès l'ouverture. */}
      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={textId}
        onClick={closeOnBackdropClick}
        className={styles.confirm}
      >
        <div className={styles.confirmContent}>
          <h2 id={titleId} className={styles.confirmTitle}>
            {t('settings.restart.confirmTitle', {
              template: t(`settings.templates.${chosenTemplate}`),
            })}
          </h2>
          <p id={textId} className={styles.confirmText}>
            {t('settings.restart.confirmText')}
          </p>
          {/* Présent dès l'ouverture, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
          <p role="alert" className={styles.settingsAlert}>
            {failureMessage}
          </p>
          <div className={styles.confirmActions}>
            <Button
              variant="secondary"
              onClick={() => dialogRef.current?.close()}
            >
              {t('settings.restart.cancel')}
            </Button>
            <Button
              variant="primary"
              disabled={restart.isPending}
              onClick={applyTemplate}
            >
              {t('settings.restart.confirm')}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
