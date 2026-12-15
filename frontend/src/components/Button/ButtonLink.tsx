import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import styles from './Button.module.scss';

type ButtonLinkProps = {
  href: string;
  variant: 'primary' | 'secondary';
  children: ReactNode;
};

// Un lien qui a l'air d'un bouton : il mène à une autre page, comme « Nouveau projet ».
export default function ButtonLink({
  href,
  variant,
  children,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={`${styles.button} ${styles[variant]}`}>
      {children}
    </Link>
  );
}
