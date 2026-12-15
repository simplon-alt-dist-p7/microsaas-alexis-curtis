'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import * as z from 'zod';
import Button from '@/components/Button/Button';
import Preferences from '@/components/Preferences/Preferences';
import TextField from '@/components/TextField/TextField';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiError, CONFLICT, postToApi, UNAUTHORIZED } from '@/lib/api';
import {
  errorsByField,
  focusFirstInvalidField,
  type FieldErrors,
} from '@/lib/form';
import styles from './new-project.module.scss';

// Les trois formats de cassette (table t_formats), avec la durée d'une face en minutes.
const FORMATS = [
  { code: 'C46', minutesPerSide: 23 },
  { code: 'C60', minutesPerSide: 30 },
  { code: 'C90', minutesPerSide: 45 },
] as const;
const DEFAULT_FORMAT = 'C60';

// La longueur maximale de l'API (CreateProjectDto), celle de t_projects.project_title.
const TITLE_MAX_LENGTH = 100;

type NewProject = {
  title: string;
  formatCode: (typeof FORMATS)[number]['code'];
};

function createProject(newProject: NewProject): Promise<void> {
  return postToApi('/projects', newProject);
}

export default function NewProjectForm() {
  const t = useTranslations('NewProject');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const creation = useMutation({
    mutationFn: createProject,
    onSuccess: async () => {
      // « Mes projets » relira sa liste, qui compte désormais ce projet.
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      router.push('/projects');
    },
    onError: (error) => {
      // Un titre déjà pris (409) est une erreur du champ : son message va sous le titre.
      if (error instanceof ApiError && error.status === CONFLICT) {
        setFieldErrors({ title: t('errors.titleTaken') });
      }
    },
  });

  const schema = z.object({
    title: z
      .string()
      .trim()
      .min(1, t('errors.titleRequired'))
      .max(TITLE_MAX_LENGTH, t('errors.titleTooLong')),
    formatCode: z.enum(['C46', 'C60', 'C90']),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = event.currentTarget;
    const result = schema.safeParse(Object.fromEntries(new FormData(form)));

    if (!result.success) {
      const errors = errorsByField(result.error);
      setFieldErrors(errors);
      focusFirstInvalidField(form, errors);
      return;
    }

    setFieldErrors({});
    creation.mutate(result.data);
  }

  const { error } = creation;
  const isUnauthorized =
    error instanceof ApiError && error.status === UNAUTHORIZED;
  const isTitleTaken = error instanceof ApiError && error.status === CONFLICT;
  // Le message d'un refus de l'API, hors titre déjà pris, vide tant qu'il n'y en a pas.
  let submissionError = '';
  if (isUnauthorized) {
    submissionError = t('errors.signInRequired');
  } else if (creation.isError && !isTitleTaken) {
    submissionError = t('errors.failed');
  }

  return (
    <main id="main" className={styles.main}>
      {/* Sur un grand écran, le titre et les préférences en tête ; sur un téléphone, ils
          sont dans la barre du haut. */}
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>{t('title')}</h1>
        <Preferences />
      </div>
      {/* noValidate : les messages viennent de la vérification ci-dessus, dans la langue
          de la page, plutôt que des bulles du navigateur. */}
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.fields}>
          <TextField
            label={t('projectTitle')}
            name="title"
            type="text"
            autoComplete="off"
            error={fieldErrors.title}
          />
          {/* Des boutons radio, comme le veut un choix unique : le clavier passe d'un
              format à l'autre avec les flèches, et chacun s'annonce avec sa durée. */}
          <fieldset className={styles.formats}>
            <legend className={styles.legend}>{t('format')}</legend>
            <div className={styles.formatChoices}>
              {FORMATS.map((format) => (
                <label key={format.code} className={styles.formatChoice}>
                  <input
                    type="radio"
                    name="formatCode"
                    value={format.code}
                    defaultChecked={format.code === DEFAULT_FORMAT}
                    className={styles.radio}
                  />
                  <span className={styles.formatCode}>{format.code}</span>{' '}
                  <span className={styles.formatSides}>
                    {t('sides', { minutes: format.minutesPerSide })}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className={styles.actionBar}>
          {/* Le message d'un refus de l'API, près du bouton qui l'a provoqué. Présent dès
              l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
          <p role="alert" className={styles.alert}>
            {submissionError}
          </p>
          {isUnauthorized && (
            <Link href="/login" className={styles.link}>
              {t('signIn')}
            </Link>
          )}
          <Button variant="primary" type="submit" disabled={creation.isPending}>
            {creation.isPending ? t('submitting') : t('submit')}
          </Button>
        </div>
      </form>
    </main>
  );
}
