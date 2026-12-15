import ArrowIcon from '@/components/ArrowIcon/ArrowIcon';
import { Link } from '@/i18n/navigation';
import styles from './BackLink.module.scss';

type BackLinkProps = {
  href: string;
  // ce que dit le lien à un lecteur d'écran : l'écran où il mène
  label: string;
};

// Le retour à l'écran précédent, réduit à sa flèche : le titre de l'écran la suit.
export default function BackLink({ href, label }: BackLinkProps) {
  return (
    <Link href={href} className={styles.back}>
      <ArrowIcon />
      <span className={styles.label}>{label}</span>
    </Link>
  );
}
