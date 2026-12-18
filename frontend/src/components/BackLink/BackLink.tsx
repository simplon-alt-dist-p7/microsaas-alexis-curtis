import ArrowIcon from '@/components/ArrowIcon/ArrowIcon';
import { Link } from '@/i18n/navigation';
import styles from './BackLink.module.scss';

type BackLinkProps = {
  href: string;
  // ce que dit le lien à un lecteur d'écran : l'écran où il mène
  label: string;
  // la grande flèche ouvre la barre d'un projet (maquette M05)
  arrowSize?: 'small' | 'large';
};

// Le retour à l'écran précédent, réduit à sa flèche : le titre de l'écran la suit.
export default function BackLink({
  href,
  label,
  arrowSize = 'small',
}: BackLinkProps) {
  return (
    <Link href={href} className={styles.back}>
      <ArrowIcon size={arrowSize} />
      <span className={styles.label}>{label}</span>
    </Link>
  );
}
