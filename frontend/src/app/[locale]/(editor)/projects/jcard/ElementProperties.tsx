import { useFormatter, useTranslations } from 'next-intl';
import { useState, type FocusEvent, type ReactNode } from 'react';
import * as z from 'zod';
import Button from '@/components/Button/Button';
import OptionRow from '@/components/OptionRow/OptionRow';
import TextAreaField from '@/components/TextAreaField/TextAreaField';
import TextField from '@/components/TextField/TextField';
import { Link } from '@/i18n/navigation';
import { ApiError, UNAUTHORIZED } from '@/lib/api';
import { errorsByField, type FieldErrors } from '@/lib/form';
import {
  isOnJcard,
  removeElement,
  updateElement,
  type ElementChanges,
  type Project,
  type ProjectElement,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import { parseDegrees, parseMillimetres, turnedBy } from './element-frame';
import styles from './jcard.module.scss';
import { hasAlert, type ElementAlerts } from './useElementAlerts';
import { useFailureMessage } from './useFailureMessage';

// Les cotes que la base garde : 9 999,99 mm au plus, un angle sous 360°.
const MAX_MM = 9999.99;
const MAX_ROTATION_DEGREES = 359.99;
const QUARTER_TURN_DEGREES = 90;
// La longueur maximale d'un texte libre dans l'API, celle de la base.
const TEXT_MAX_LENGTH = 500;

type Frame = {
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
  rotationDegrees: number;
};

// Ce qui a changé dans le cadre : seules ces cotes partent vers l'API.
function changesOf(element: ProjectElement, frame: Frame): ElementChanges {
  const changes: ElementChanges = {};
  for (const key of [
    'posXMm',
    'posYMm',
    'widthMm',
    'heightMm',
    'rotationDegrees',
  ] as const) {
    if (frame[key] !== element[key]) {
      changes[key] = frame[key];
    }
  }
  return changes;
}

type ElementPropertiesProps = {
  project: Project;
  element: ProjectElement;
  alerts: ElementAlerts;
  onRemoved: () => void;
  // une action de plus, à côté de « Supprimer » : « Terminé », dans la feuille basse (M06c)
  children?: ReactNode;
};

// L'élément sélectionné (maquettes D04 et M06c) : sa position et sa taille en millimètres, sa
// rotation, deux quarts de tour et sa suppression. Chaque champ s'enregistre quand on le quitte.
export default function ElementProperties({
  project,
  element,
  alerts,
  onRemoved,
  children,
}: Readonly<ElementPropertiesProps>) {
  const t = useTranslations('Jcard');
  // « Se connecter » est commun aux étapes de l'éditeur
  const tEditor = useTranslations('Editor');
  const format = useFormatter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const update = useProjectWrite(
    project.id,
    (current, changes: ElementChanges) =>
      updateElement(project.id, current.version, element.number, changes),
  );
  const removal = useProjectWrite(
    project.id,
    (current, elementNumber: number) =>
      removeElement(project.id, current.version, elementNumber),
  );
  const failure = update.error ?? removal.error;
  const failureMessage = useFailureMessage(failure);
  const isUnauthorized =
    failure instanceof ApiError && failure.status === UNAUTHORIZED;

  // Une cote saisie, en millimètres, entre son minimum et 9 999,99 mm.
  function millimetres(minimumMm: number, tooSmallMessage: string) {
    return z.string().transform((text, context) => {
      const valueMm = parseMillimetres(text);
      if (valueMm === null) {
        context.addIssue(t('elements.errors.lengthInvalid'));
        return z.NEVER;
      }
      if (valueMm < minimumMm) {
        context.addIssue(tooSmallMessage);
        return z.NEVER;
      }
      if (valueMm > MAX_MM) {
        context.addIssue(t('elements.errors.tooLarge'));
        return z.NEVER;
      }
      return valueMm;
    });
  }
  const sizeZero = t('elements.errors.sizeZero');
  const schema = z.object({
    posXMm: millimetres(0, t('elements.errors.lengthInvalid')),
    posYMm: millimetres(0, t('elements.errors.lengthInvalid')),
    // une taille nulle ne se verrait pas
    widthMm: millimetres(0.01, sizeZero),
    heightMm: millimetres(0.01, sizeZero),
    rotationDegrees: z.string().transform((text, context) => {
      const degrees = parseDegrees(text);
      if (degrees === null || degrees > MAX_ROTATION_DEGREES) {
        context.addIssue(t('elements.errors.angleInvalid'));
        return z.NEVER;
      }
      return degrees;
    }),
  });

  // Le contenu d'un texte libre, vérifié comme dans l'API.
  const contentSchema = z.object({
    content: z
      .string()
      .trim()
      .min(1, t('elements.errors.contentRequired'))
      .max(TEXT_MAX_LENGTH, t('elements.errors.contentTooLong')),
  });

  // Un champ quitté : la saisie est vérifiée, puis seuls les changements partent.
  function handleBlur(event: FocusEvent<HTMLFormElement>): void {
    const entries = Object.fromEntries(new FormData(event.currentTarget));
    const frame = schema.safeParse(entries);
    // le champ du texte n'existe que pour un texte libre
    const text =
      element.type === 'text' ? contentSchema.safeParse(entries) : null;
    const errors: FieldErrors = {};
    if (!frame.success) {
      Object.assign(errors, errorsByField(frame.error));
    }
    if (text !== null && !text.success) {
      Object.assign(errors, errorsByField(text.error));
    }
    setFieldErrors(errors);
    if (!frame.success || Object.keys(errors).length > 0) {
      return;
    }
    const changes = changesOf(element, frame.data);
    if (
      element.type === 'text' &&
      text?.success === true &&
      text.data.content !== element.content
    ) {
      changes.content = text.data.content;
    }
    if (Object.keys(changes).length === 0) {
      return;
    }
    update.mutate(changes);
  }

  // Un quart de tour, dans un sens (−90°) ou dans l'autre (+90°).
  function turn(turnDegrees: number): void {
    update.mutate({
      rotationDegrees: turnedBy(element.rotationDegrees, turnDegrees),
    });
  }

  // Une cote telle que le champ l'affiche : « 12,5 mm », dans la langue de la page.
  function shownMm(valueMm: number): string {
    return `${format.number(valueMm, { minimumFractionDigits: 1, maximumFractionDigits: 2 })} mm`;
  }

  return (
    // Chaque champ a pour clé sa valeur : quand elle change, ailleurs (forme de la J-card) ou
    // par la réponse de l'API, le champ repart d'elle, sans toucher aux autres.
    // noValidate : les messages viennent de la vérification ci-dessus, dans la langue de la page.
    <form className={styles.properties} onBlur={handleBlur} noValidate>
      {/* Les alertes, en phrases : ce qu'il se passerait à l'impression, et quoi faire. */}
      {hasAlert(alerts) && (
        <ul className={styles.alertList}>
          {alerts.crossesFold && <li>{t('alerts.crossesFoldHelp')}</li>}
          {alerts.crossesWindow && <li>{t('alerts.crossesWindowHelp')}</li>}
          {!alerts.crossesFold &&
            !alerts.crossesWindow &&
            alerts.leavesSafeArea && (
              <li>
                {isOnJcard(element)
                  ? t('alerts.leavesSafeAreaHelp')
                  : t('alerts.leavesStickerSafeAreaHelp')}
              </li>
            )}
          {alerts.lowResolution && <li>{t('alerts.lowResolutionHelp')}</li>}
          {alerts.textTooSmall && <li>{t('alerts.textTooSmallHelp')}</li>}
        </ul>
      )}
      {element.type === 'text' && (
        <TextAreaField
          key={`content-${element.content}`}
          label={t('elements.content')}
          name="content"
          rows={3}
          required
          defaultValue={element.content}
          error={fieldErrors.content}
        />
      )}
      <div className={styles.frameFields}>
        <TextField
          key={`x-${element.posXMm}`}
          label={t('elements.x')}
          name="posXMm"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={shownMm(element.posXMm)}
          error={fieldErrors.posXMm}
        />
        <TextField
          key={`y-${element.posYMm}`}
          label={t('elements.y')}
          name="posYMm"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={shownMm(element.posYMm)}
          error={fieldErrors.posYMm}
        />
        <TextField
          key={`width-${element.widthMm}`}
          label={t('elements.width')}
          name="widthMm"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={shownMm(element.widthMm)}
          error={fieldErrors.widthMm}
        />
        <TextField
          key={`height-${element.heightMm}`}
          label={t('elements.height')}
          name="heightMm"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={shownMm(element.heightMm)}
          error={fieldErrors.heightMm}
        />
      </div>
      <div className={styles.rotationRow}>
        <TextField
          key={`rotation-${element.rotationDegrees}`}
          label={t('elements.rotation')}
          name="rotationDegrees"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={`${format.number(element.rotationDegrees, { maximumFractionDigits: 2 })}°`}
          error={fieldErrors.rotationDegrees}
        />
        {/* Le nom de chaque bouton contient ce qu'il montre, « 90° » (WCAG 2.5.3). */}
        <button
          type="button"
          aria-label={t('elements.rotateLeft')}
          onClick={() => turn(-QUARTER_TURN_DEGREES)}
          className={styles.turnButton}
        >
          <RotateIcon direction="left" />
          90°
        </button>
        <button
          type="button"
          aria-label={t('elements.rotateRight')}
          onClick={() => turn(QUARTER_TURN_DEGREES)}
          className={styles.turnButton}
        >
          <RotateIcon direction="right" />
          90°
        </button>
      </div>
      {/* D04a : une image assombrie garde lisible ce qui est posé dessus. La case suit le choix
          pendant son enregistrement. */}
      {element.type === 'image' && (
        <OptionRow
          label={t('elements.darkened')}
          checked={
            update.isPending && update.variables.darkened !== undefined
              ? update.variables.darkened
              : element.darkened
          }
          onChange={(darkened) => update.mutate({ darkened })}
        />
      )}
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
      {isUnauthorized && (
        <Link href="/login" className={styles.settingsLink}>
          {tEditor('signIn')}
        </Link>
      )}
      <div className={styles.propertiesActions}>
        <Button
          variant="secondary"
          disabled={removal.isPending}
          onClick={() =>
            removal.mutate(element.number, { onSuccess: () => onRemoved() })
          }
        >
          {t('elements.remove')}
        </Button>
        {children}
      </div>
    </form>
  );
}

// Une flèche en arc, pour un quart de tour : dessinée en SVG plutôt qu'avec les caractères ↺ et
// ↻, absents des polices servies. Vers la gauche, c'est la même flèche, retournée.
function RotateIcon({ direction }: Readonly<{ direction: 'left' | 'right' }>) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.rotateIcon}>
      <g
        transform={
          direction === 'left' ? 'translate(16 0) scale(-1 1)' : undefined
        }
      >
        <path d="M2.5 8a5.5 5.5 0 1 1 5.5 5.5" />
        <path d="M10 11.5 8 13.5 10 15.5" />
      </g>
    </svg>
  );
}
