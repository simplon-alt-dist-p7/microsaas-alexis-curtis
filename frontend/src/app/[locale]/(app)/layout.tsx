import type { ReactNode } from 'react';
import styles from './app.module.scss';
import Sidebar from './Sidebar';

// Les écrans de l'application (« Mes projets », « Nouveau projet ») : sur un grand écran,
// la colonne de navigation à gauche et l'écran à droite ; sur un téléphone, l'écran seul.
export default function AppLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className={styles.app}>
      <Sidebar />
      <div>{children}</div>
    </div>
  );
}
