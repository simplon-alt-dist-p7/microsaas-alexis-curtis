'use client';

import { useMutation } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import * as z from 'zod';
import Button from '@/components/Button/Button';
import TextField from '@/components/TextField/TextField';
import { Link } from '@/i18n/navigation';
import { ApiError, BAD_REQUEST, TOO_MANY_REQUESTS } from '@/lib/api';
import {
  errorsByField,
  focusFirstInvalidField,
  type FieldErrors,
} from '@/lib/form';
import account from '../account.module.scss';
import { register, type Registration } from './registration';

// Les limites de l'API (RegisterDto). Le formulaire les vérifie avant l'envoi pour
// répondre tout de suite ; l'API les vérifie de nouveau et reste seule juge.
const NAME_MAX_LENGTH = 50;
const EMAIL_MAX_LENGTH = 250;
const PASSWORD_MIN_LENGTH = 12;

type SignupFormProps = {
  onRegistered: (registration: Registration) => void;
};

export default function SignupForm({ onRegistered }: SignupFormProps) {
  const t = useTranslations('Signup');
  const locale = useLocale();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const registration = useMutation({
    mutationFn: register,
    onSuccess: (_response, sentRegistration) => onRegistered(sentRegistration),
  });

  const schema = z.object({
    name: z
      .string()
      .trim()
      .min(1, t('errors.nameRequired'))
      .max(NAME_MAX_LENGTH, t('errors.nameTooLong')),
    email: z
      .email(t('errors.emailInvalid'))
      .max(EMAIL_MAX_LENGTH, t('errors.emailTooLong')),
    password: z.string().min(PASSWORD_MIN_LENGTH, t('errors.passwordTooShort')),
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
    registration.mutate({ ...result.data, interfaceLanguage: locale });
  }

  // Le message d'un refus de l'API, vide tant qu'il n'y en a pas.
  function submissionError(): string {
    if (!registration.isError) {
      return '';
    }
    const { error } = registration;
    if (error instanceof ApiError && error.status === TOO_MANY_REQUESTS) {
      return t('errors.tooManyAttempts');
    }
    if (error instanceof ApiError && error.status === BAD_REQUEST) {
      return t('errors.invalid');
    }
    return t('errors.failed');
  }

  return (
    <>
      <h1 className={account.title}>{t('title')}</h1>
      {/* noValidate : les messages viennent de la vérification ci-dessus, dans la langue de
          la page, plutôt que des bulles du navigateur. */}
      <form className={account.form} onSubmit={handleSubmit} noValidate>
        <TextField
          label={t('name')}
          name="name"
          type="text"
          autoComplete="name"
          error={fieldErrors.name}
        />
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
          autoComplete="new-password"
          hint={t('passwordHint')}
          error={fieldErrors.password}
        />
        <div className={account.action}>
          <Button
            variant="primary"
            type="submit"
            disabled={registration.isPending}
          >
            {registration.isPending ? t('submitting') : t('submit')}
          </Button>
          <p role="alert" className={`${account.feedback} ${account.alert}`}>
            {submissionError()}
          </p>
        </div>
      </form>
      <Link href="/login" className={account.link}>
        {t('login')}
      </Link>
    </>
  );
}
