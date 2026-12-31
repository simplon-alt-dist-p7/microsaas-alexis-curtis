import styles from './OptionRow.module.scss';

type OptionRowProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

// Une option à cocher (composant OptionRow de la maquette). La vraie case à cocher est
// cachée sous son dessin : le clavier la coche avec Espace, un lecteur d'écran l'annonce.
export default function OptionRow({
  label,
  checked,
  onChange,
}: OptionRowProps) {
  return (
    <label className={styles.row}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        className={styles.checkbox}
      />
      <span className={styles.box} aria-hidden="true">
        <svg viewBox="0 0 10 7" className={styles.checkmark}>
          <path d="M1 3.5 3.8 6 9 1" />
        </svg>
      </span>
      {label}
    </label>
  );
}
