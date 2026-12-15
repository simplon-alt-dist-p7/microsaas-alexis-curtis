import { useTranslations } from 'next-intl';
import ArrowIcon from '@/components/ArrowIcon/ArrowIcon';
import { Link } from '@/i18n/navigation';
import styles from './HomeLink.module.scss';

// Le retour à l'accueil, dans la barre du haut : il s'annonce « Curtis ».
export default function HomeLink() {
  const t = useTranslations('TopBar');

  return (
    <Link href="/" className={styles.home}>
      <ArrowIcon />
      {t('home')}
    </Link>
  );
}
