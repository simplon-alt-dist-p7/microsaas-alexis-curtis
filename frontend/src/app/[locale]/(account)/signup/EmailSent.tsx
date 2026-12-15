'use client';

import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Button from '@/components/Button/Button';
import { Link } from '@/i18n/navigation';
import { ApiError, TOO_MANY_REQUESTS } from '@/lib/api';
import { focusOnMount } from '@/lib/focus';
import account from '../account.module.scss';
import { register, type Registration } from './registration';

type EmailSentProps = {
  registration: Registration;
};

// Après l'inscription : l'e-mail est parti. Le renvoyer, c'est refaire la même inscription :
// tant que l'adresse n'est pas confirmée, l'API la remplace et envoie un nouveau lien.
export default function EmailSent({ registration }: EmailSentProps) {
  const t = useTranslations('EmailSent');
  const resending = useMutation({ mutationFn: register });

  function resendError(): string {
    if (!resending.isError) {
      return '';
    }
    const { error } = resending;
    if (error instanceof ApiError && error.status === TOO_MANY_REQUESTS) {
      return t('tooManyAttempts');
    }
    return t('failed');
  }

  return (
    <>
      <h1 ref={focusOnMount} tabIndex={-1} className={account.title}>
        {t('title')}
      </h1>
      <p className={account.text}>{t('sent')}</p>
      <p className={account.muted}>{t('notReceived')}</p>
      <div className={account.action}>
        <Button
          variant="secondary"
          disabled={resending.isPending}
          onClick={() => resending.mutate(registration)}
        >
          {resending.isPending ? t('resending') : t('resend')}
        </Button>
        <p role="status" className={account.feedback}>
          {resending.isSuccess ? t('resent') : ''}
        </p>
        <p role="alert" className={`${account.feedback} ${account.alert}`}>
          {resendError()}
        </p>
      </div>
      <Link href="/login" className={account.link}>
        {t('login')}
      </Link>
    </>
  );
}
