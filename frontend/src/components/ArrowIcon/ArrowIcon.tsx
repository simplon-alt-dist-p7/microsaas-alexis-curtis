import styles from './ArrowIcon.module.scss';

// La flèche « ← » de la maquette, dessinée, en deux tailles : la petite suit les libellés en
// capitales (JetBrains Mono, servie par Google Fonts, n'a pas ce signe), la grande ouvre la
// barre d'un projet (M05). Décorative, elle n'est pas lue ; le lien qui la porte dit où il
// mène.
export default function ArrowIcon({
  size = 'small',
}: Readonly<{ size?: 'small' | 'large' }>) {
  if (size === 'large') {
    return (
      <svg className={styles.large} viewBox="0 0 15 12" aria-hidden="true">
        <path d="M15 6 H0 M6 11 L0 6 L6 1" />
      </svg>
    );
  }
  return (
    <svg className={styles.small} viewBox="0 0 6 6" aria-hidden="true">
      <path d="M5.5 3 H0.5 M3 0.5 L0.5 3 L3 5.5" />
    </svg>
  );
}
