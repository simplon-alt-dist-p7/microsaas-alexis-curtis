import type { ReactNode } from 'react';
import styles from './TopBar.module.scss';

// La barre du haut des écrans. Chaque écran y pose ce qui lui revient : le retour à
// l'accueil sur les écrans du compte, son titre sur les écrans de l'application.
export default function TopBar({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <header className={styles.bar}>{children}</header>;
}
