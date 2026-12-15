import styles from './ArrowIcon.module.scss';

// La flèche « ← » de la maquette, dessinée : JetBrains Mono, servie par Google Fonts, n'a
// pas ce signe. Décorative, elle n'est pas lue ; le lien qui la porte dit où il mène.
export default function ArrowIcon() {
  return (
    <svg className={styles.arrow} viewBox="0 0 6 6" aria-hidden="true">
      <path d="M5.5 3 H0.5 M3 0.5 L0.5 3 L3 5.5" />
    </svg>
  );
}
