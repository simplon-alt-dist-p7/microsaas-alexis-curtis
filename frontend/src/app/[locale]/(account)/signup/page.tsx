import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import Signup from './Signup';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Signup');

  return { title: t('title') };
}

export default function SignupPage() {
  return <Signup />;
}
