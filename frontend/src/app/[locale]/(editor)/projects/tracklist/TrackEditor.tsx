import { useTranslations } from 'next-intl';
import { useState, type FocusEvent } from 'react';
import Button from '@/components/Button/Button';
import TextField from '@/components/TextField/TextField';
import { Link } from '@/i18n/navigation';
import { ApiError, PRECONDITION_FAILED, UNAUTHORIZED } from '@/lib/api';
import { formatDuration } from '@/lib/duration';
import type { FieldErrors } from '@/lib/form';
import {
  positionOf,
  removeTrack,
  updateTrack,
  type ListeningSide,
  type NewTrack,
  type ProjectTrack,
  type TrackChanges,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './tracklist.module.scss';
import { useTrackValidation } from './useTrackValidation';

// Ce qui a changé dans un titre : seuls ces champs partent vers l'API.
function changesOf(track: ProjectTrack, edited: NewTrack): TrackChanges {
  const changes: TrackChanges = {};
  if (edited.title !== track.title) {
    changes.title = edited.title;
  }
  if (edited.artist !== track.artist) {
    changes.artist = edited.artist;
  }
  if (edited.durationSeconds !== track.durationSeconds) {
    changes.durationSeconds = edited.durationSeconds;
  }
  return changes;
}

type TrackEditorProps = {
  projectId: number;
  track: ProjectTrack;
  onRemoved: (track: ProjectTrack) => void;
  onSideChanged: (track: ProjectTrack, side: ListeningSide) => void;
};

// Un titre ouvert sur place : ses champs se modifient, et chacun s'enregistre quand on le
// quitte (sauvegarde automatique, DESIGN : aucun bouton « Enregistrer »).
export default function TrackEditor({
  projectId,
  track,
  onRemoved,
  onSideChanged,
}: TrackEditorProps) {
  const t = useTranslations('Tracklist');
  // « Se connecter » est commun aux étapes de l'éditeur
  const tEditor = useTranslations('Editor');
  const validateTrack = useTrackValidation();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [savedMessage, setSavedMessage] = useState('');
  // Le titre se désigne par son identifiant ; sa position se lit au moment d'écrire.
  const update = useProjectWrite(projectId, (current, changes: TrackChanges) =>
    updateTrack(
      projectId,
      current.version,
      positionOf(current.project, track.id),
      changes,
    ),
  );
  // Changer de face est un choix de l'utilisateur, que l'API garde (US-05).
  const sideChange = useProjectWrite(
    projectId,
    (current, side: ListeningSide) =>
      updateTrack(
        projectId,
        current.version,
        positionOf(current.project, track.id),
        { listeningSide: side },
      ),
  );
  const otherSide: ListeningSide = track.listeningSide === 'A' ? 'B' : 'A';
  const removal = useProjectWrite(projectId, (current, trackId: number) =>
    removeTrack(
      projectId,
      current.version,
      positionOf(current.project, trackId),
    ),
  );

  // Un champ quitté : la saisie est vérifiée, puis seuls les champs changés partent.
  function handleBlur(event: FocusEvent<HTMLFormElement>): void {
    const result = validateTrack(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!result.success) {
      setFieldErrors(result.errors);
      return;
    }
    setFieldErrors({});
    const changes = changesOf(track, result.track);
    if (Object.keys(changes).length === 0) {
      return;
    }
    setSavedMessage('');
    update.mutate(changes, {
      onSuccess: () => setSavedMessage(t('trackSaved')),
    });
  }

  const failure = removal.error ?? sideChange.error ?? update.error;
  const isUnauthorized =
    failure instanceof ApiError && failure.status === UNAUTHORIZED;
  // Le message d'un refus de l'API, vide tant qu'il n'y en a pas.
  let submissionError = '';
  if (isUnauthorized) {
    submissionError = t('errors.signInRequired');
  } else if (
    failure instanceof ApiError &&
    failure.status === PRECONDITION_FAILED
  ) {
    submissionError = t('errors.editConflict');
  } else if (removal.isError) {
    submissionError = t('errors.removeFailed');
  } else if (sideChange.isError) {
    submissionError = t('errors.sideFailed');
  } else if (update.isError) {
    submissionError = t('errors.saveFailed');
  }

  return (
    // noValidate : les messages viennent de la vérification ci-dessus, dans la langue de la
    // page. Le formulaire n'a pas de bouton d'envoi : chaque champ s'enregistre seul.
    <form className={styles.trackEditor} onBlur={handleBlur} noValidate>
      <TextField
        label={t('trackTitle')}
        name="title"
        type="text"
        autoComplete="off"
        defaultValue={track.title}
        error={fieldErrors.title}
      />
      <div className={styles.artistAndDuration}>
        <TextField
          label={t('artist')}
          name="artist"
          type="text"
          autoComplete="off"
          defaultValue={track.artist}
          error={fieldErrors.artist}
        />
        <TextField
          label={t('duration')}
          name="duration"
          type="text"
          autoComplete="off"
          defaultValue={formatDuration(track.durationSeconds)}
          error={fieldErrors.duration}
        />
      </div>
      {/* Les messages sont présents dès l'affichage, vides : un lecteur d'écran annonce le
          texte qui y apparaît. */}
      <div className={styles.addTrackActions}>
        <p role="alert" className={styles.formAlert}>
          {submissionError}
        </p>
        {isUnauthorized && (
          <Link href="/login" className={styles.link}>
            {tEditor('signIn')}
          </Link>
        )}
        <div className={styles.editorButtons}>
          <Button
            variant="secondary"
            disabled={sideChange.isPending}
            onClick={() =>
              sideChange.mutate(otherSide, {
                onSuccess: () => onSideChanged(track, otherSide),
              })
            }
          >
            {t('moveToSide', { side: otherSide })}
          </Button>
          <Button
            variant="secondary"
            disabled={removal.isPending}
            onClick={() =>
              removal.mutate(track.id, { onSuccess: () => onRemoved(track) })
            }
          >
            {removal.isPending ? t('removing') : t('removeTrack')}
          </Button>
        </div>
        <p role="status" className={styles.formStatus}>
          {savedMessage}
        </p>
      </div>
    </form>
  );
}
