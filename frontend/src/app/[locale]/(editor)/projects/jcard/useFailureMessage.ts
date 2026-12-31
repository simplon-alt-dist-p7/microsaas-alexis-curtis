import { useTranslations } from 'next-intl';
import {
  ApiError,
  CONFLICT,
  PRECONDITION_FAILED,
  UNAUTHORIZED,
} from '@/lib/api';

// Le message d'un refus de l'API pour un réglage de la J-card, vide tant qu'il n'y en a pas.
export function useFailureMessage(failure: Error | null): string {
  const t = useTranslations('Jcard');
  if (failure === null) {
    return '';
  }
  if (failure instanceof ApiError && failure.status === UNAUTHORIZED) {
    return t('errors.signInRequired');
  }
  if (failure instanceof ApiError && failure.status === PRECONDITION_FAILED) {
    return t('errors.editConflict');
  }
  // seul un nombre de volets est refusé ainsi : un volet à retirer porte des éléments
  if (failure instanceof ApiError && failure.status === CONFLICT) {
    return t('errors.panelsInUse');
  }
  return t('errors.saveFailed');
}
