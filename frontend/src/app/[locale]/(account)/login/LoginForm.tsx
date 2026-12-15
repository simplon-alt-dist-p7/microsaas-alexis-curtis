'use client';

import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import * as z from 'zod';
import Button from '@/components/Button/Button';
import TextField from '@/components/TextField/TextField';
import { Link, useRouter } from '@/i18n/navigation';
import {
  ApiError,
  FORBIDDEN,
  postToApi,
  TOO_MANY_REQUESTS,
  UNAUTHORIZED,
} from '@/lib/api';
import {
  errorsByField,
  focusFirstInvalidField,
  type FieldErrors,
} from '@/lib/form';
import account from '../account.module.scss';

type Credentials = {
  email: string;
  password: string;
};

function logIn(credentials: Credentials): Promise<void> {
  return postToApi('/auth/login', credentials);
}

export default function LoginForm() {
  const t = useTranslations('Login');
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const login = useMutation({
    mutationFn: logIn,
    // L'API a posé le cookie de session : l'utilisateur retrouve ses projets.
    onSuccess: () => router.push('/projects'),
  });

  // Aucune règle de longueur ici : l'écran de connexion n'apprend rien des règles des mots
  // de passe à qui essaie de deviner.
  const schema = z.object({
    email: z.email(t('errors.emailInvalid')),
    password: z.string().min(1, t('errors.passwordRequired')),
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
    login.mutate(result.data);
  }

  // Le message d'un refus de l'API, vide tant qu'il n'y en a pas. Une adresse inconnue et
  // un mot de passe faux reçoivent le même 401 : l'écran ne dit pas qui a un compte.
  function submissionError(): string {
    if (!login.isError) {
      return '';
    }
    const { error } = login;
    if (error instanceof ApiError && error.status === UNAUTHORIZED) {
      return t('errors.invalidCredentials');
    }
    if (error instanceof ApiError && error.status === FORBIDDEN) {
      return t('errors.unconfirmed');
    }
    if (error instanceof ApiError && error.status === TOO_MANY_REQUESTS) {
      return t('errors.tooManyAttempts');
    }
    return t('errors.failed');
  }

  return (
    <>
      <h1 className={account.title}>{t('title')}</h1>
      <form className={account.form} onSubmit={handleSubmit} noValidate>
        <TextField
          label={t('email')}
          name="email"
          type="email"
          autoComplete="email"
          error={fieldErrors.email}
        />
        <TextField
          label={t('password')}
          name="password"
          type="password"
          autoComplete="current-password"
          error={fieldErrors.password}
        />
        <div className={account.action}>
          <Button variant="primary" type="submit" disabled={login.isPending}>
            {login.isPending ? t('submitting') : t('submit')}
          </Button>
          <p role="alert" className={`${account.feedback} ${account.alert}`}>
            {submissionError()}
          </p>
        </div>
      </form>
      <Link href="/signup" className={account.link}>
        {t('signup')}
      </Link>
    </>
  );
}
