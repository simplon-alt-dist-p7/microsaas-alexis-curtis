import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import Button from '@/components/Button/Button';
import TextField from '@/components/TextField/TextField';
import { Link } from '@/i18n/navigation';
import { ApiError, PRECONDITION_FAILED, UNAUTHORIZED } from '@/lib/api';
import { focusOnMount } from '@/lib/focus';
import { focusFirstInvalidField, type FieldErrors } from '@/lib/form';
import { addTrack, type ListeningSide, type NewTrack } from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './tracklist.module.scss';
import { useTrackValidation } from './useTrackValidation';

// Donne le focus au champ du titre, après la réponse de l'API : on enchaîne les saisies.
function focusTitleField(form: HTMLFormElement): void {
  const titleField = form.elements.namedItem('title');
  if (titleField instanceof HTMLInputElement) {
    titleField.focus();
  }
}

type AddTrackFormProps = {
  projectId: number;
  // ouvert d'emblée sur une liste vide (maquette M05a)
  startsOpen: boolean;
  // la face où l'API a rangé le titre : l'écran l'affiche
  onAdded: (side: ListeningSide) => void;
};

// L'ajout d'un titre (maquettes M05 et M05a). Il part en fin de liste, et l'API le range
// sur une face selon la règle de répartition.
export default function AddTrackForm({
  projectId,
  startsOpen,
  onAdded,
}: AddTrackFormProps) {
  const t = useTranslations('Tracklist');
  // « Se connecter » est commun aux étapes de l'éditeur
  const tEditor = useTranslations('Editor');
  const validateTrack = useTrackValidation();
  const [isOpen, setIsOpen] = useState(startsOpen);
  // Fermé au départ, le formulaire ne s'ouvre que par son bouton, qui disparaît : le champ
  // du titre prend alors le focus, pour que le clavier ne se perde pas.
  const [startedClosed] = useState(!startsOpen);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [addedMessage, setAddedMessage] = useState('');
  const addition = useProjectWrite(projectId, (current, track: NewTrack) =>
    addTrack(projectId, current.version, track),
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = event.currentTarget;
    const result = validateTrack(Object.fromEntries(new FormData(form)));

    if (!result.success) {
      setFieldErrors(result.errors);
      focusFirstInvalidField(form, result.errors);
      return;
    }

    setFieldErrors({});
    setAddedMessage('');
    addition.mutate(result.track, {
      onSuccess: ({ project }) => {
        // le titre ajouté est le dernier de la liste
        const addedTrack = project.tracks[project.tracks.length - 1];
        setAddedMessage(t('added', { side: addedTrack.listeningSide }));
        onAdded(addedTrack.listeningSide);
        form.reset();
        focusTitleField(form);
      },
      // Le bouton, désactivé pendant l'envoi, a perdu le focus : il revient au titre, la
      // saisie intacte, et Entrée la renvoie.
      onError: () => {
        focusTitleField(form);
      },
    });
  }

  if (!isOpen) {
    return (
      <Button variant="ghost" onClick={() => setIsOpen(true)}>
        <span aria-hidden="true">+</span>
        {t('addTrack')}
      </Button>
    );
  }

  const { error } = addition;
  const isUnauthorized =
    error instanceof ApiError && error.status === UNAUTHORIZED;
  // Le message d'un refus de l'API, vide tant qu'il n'y en a pas.
  let submissionError = '';
  if (isUnauthorized) {
    submissionError = t('errors.signInRequired');
  } else if (
    error instanceof ApiError &&
    error.status === PRECONDITION_FAILED
  ) {
    submissionError = t('errors.versionConflict');
  } else if (addition.isError) {
    submissionError = t('errors.failed');
  }

  return (
    // noValidate : les messages viennent de la vérification ci-dessus, dans la langue de la
    // page, plutôt que des bulles du navigateur.
    <form className={styles.addTrack} onSubmit={handleSubmit} noValidate>
      <h2 className={styles.addTrackTitle}>{t('addTrack')}</h2>
      <TextField
        label={t('trackTitle')}
        name="title"
        type="text"
        autoComplete="off"
        error={fieldErrors.title}
        ref={startedClosed ? focusOnMount : undefined}
      />
      <div className={styles.artistAndDuration}>
        <TextField
          label={t('artist')}
          name="artist"
          type="text"
          autoComplete="off"
          error={fieldErrors.artist}
        />
        <TextField
          label={t('duration')}
          name="duration"
          type="text"
          autoComplete="off"
          placeholder={t('durationExample')}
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
        <Button variant="secondary" type="submit" disabled={addition.isPending}>
          {addition.isPending ? t('submitting') : t('submit')}
        </Button>
        <p role="status" className={styles.formStatus}>
          {addedMessage}
        </p>
      </div>
    </form>
  );
}
