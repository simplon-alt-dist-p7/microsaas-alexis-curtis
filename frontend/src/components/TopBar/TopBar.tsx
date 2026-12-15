import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import styles from './TopBar.module.scss';

// La barre du haut des écrans : le retour à l'accueil.
export default function TopBar() {
  const t = useTranslations('TopBar');

  return (
    <header className={styles.bar}>
      <Link href="/" className={styles.home}>
        {/* Flèche dessinée : JetBrains Mono, servie par Google Fonts, n'a pas le signe « ← ».
            Décorative, elle n'est pas lue : le lien s'annonce « Curtis ». */}
        <svg className={styles.arrow} viewBox="0 0 6 6" aria-hidden="true">
          <path d="M5.5 3 H0.5 M3 0.5 L0.5 3 L3 5.5" />
        </svg>
        {t('home')}
      </Link>
    </header>
  );
}
