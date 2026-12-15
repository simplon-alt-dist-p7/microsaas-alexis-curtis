import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import LoginForm from './LoginForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Login');

  return { title: t('title') };
}

export default function LoginPage() {
  return <LoginForm />;
}
