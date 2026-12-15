import type { Locale } from 'next-intl';
import { postToApi } from '@/lib/api';

// Ce que l'API attend pour créer un compte : la langue est celle de la page.
export type Registration = {
  name: string;
  email: string;
  password: string;
  interfaceLanguage: Locale;
};

export function register(registration: Registration): Promise<void> {
  return postToApi('/auth/register', registration);
}
