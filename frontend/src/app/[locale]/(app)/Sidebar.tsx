'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { fetchCurrentUser } from '@/lib/current-user';
import styles from './app.module.scss';

const NAVIGATION = [
  { href: '/projects', label: 'projects' },
  { href: '/projects/new', label: 'newProject' },
] as const;

// La colonne de navigation des écrans de l'application, sur un grand écran (maquette D02) :
// l'accueil, les écrans, et la personne connectée.
export default function Sidebar() {
  const t = useTranslations('AppNav');
  const pathname = usePathname();
  const currentUser = useQuery({
    queryKey: ['currentUser'],
    queryFn: fetchCurrentUser,
  });

  return (
    <div className={styles.sidebar}>
      <div className={styles.sidebarTop}>
        <Link href="/" className={styles.home}>
          {t('home')}
        </Link>
        <nav aria-label={t('label')}>
          <ul className={styles.navigation}>
            {NAVIGATION.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  // aria-current : l'écran en cours, annoncé par un lecteur d'écran
                  aria-current={pathname === item.href ? 'page' : undefined}
                  className={styles.navigationLink}
                >
                  {t(item.label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {currentUser.isSuccess && (
        <p className={styles.account}>{currentUser.data.name}</p>
      )}
    </div>
  );
}
