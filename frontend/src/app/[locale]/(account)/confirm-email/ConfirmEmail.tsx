'use client';

import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import Button from '@/components/Button/Button';
import { Link } from '@/i18n/navigation';
import { ApiError, BAD_REQUEST, postToApi } from '@/lib/api';
import { focusOnMount } from '@/lib/focus';
import account from '../account.module.scss';

function confirmEmail(token: string): Promise<void> {
  return postToApi('/auth/confirm-email', { token });
}

// Lien tronqué, expiré ou déjà utilisé : l'inscription en envoie un nouveau.
function InvalidLink() {
  const t = useTranslations('ConfirmEmail');

  return (
    <>
      <h1 ref={focusOnMount} tabIndex={-1} className={account.title}>
        {t('invalidTitle')}
      </h1>
      <p className={account.text}>{t('invalid')}</p>
      <Link href="/signup" className={account.link}>
        {t('signup')}
      </Link>
    </>
  );
}

// La page ouverte par le lien de l'e-mail. Elle n'envoie le jeton qu'au clic : des
// messageries ouvrent les liens pour les analyser, et confirmeraient l'adresse à la place
// de son propriétaire.
export default function ConfirmEmail() {
  const t = useTranslations('ConfirmEmail');
  const token = useSearchParams().get('token');
  const confirmation = useMutation({ mutationFn: confirmEmail });

  if (token === null) {
    return <InvalidLink />;
  }
  const { error } = confirmation;
  if (error instanceof ApiError && error.status === BAD_REQUEST) {
    return <InvalidLink />;
  }

  if (confirmation.isSuccess) {
    return (
      <>
        <h1 ref={focusOnMount} tabIndex={-1} className={account.title}>
          {t('confirmedTitle')}
        </h1>
        <p className={account.text}>{t('confirmed')}</p>
        <Link href="/login" className={account.link}>
          {t('login')}
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className={account.title}>{t('title')}</h1>
      <p className={account.text}>{t('intro')}</p>
      <div className={account.action}>
        <Button
          variant="primary"
          disabled={confirmation.isPending}
          onClick={() => confirmation.mutate(token)}
        >
          {confirmation.isPending ? t('submitting') : t('submit')}
        </Button>
        <p role="alert" className={`${account.feedback} ${account.alert}`}>
          {confirmation.isError ? t('failed') : ''}
        </p>
      </div>
    </>
  );
}
