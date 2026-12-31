import { useId } from 'react';
import styles from './TextAreaField.module.scss';

type TextAreaFieldProps = {
  label: string;
  name: string;
  // Le nombre de lignes visibles ; Entrée y passe à la ligne.
  rows: number;
  // Un champ facultatif ne s'annonce pas comme obligatoire.
  required: boolean;
  // Aide affichée sous le champ ; un message d'erreur la remplace.
  hint?: string;
  error?: string;
  // La valeur de départ, que l'utilisateur change ensuite librement.
  defaultValue?: string;
};

// Un champ de plusieurs lignes, à l'image de TextField : chaque retour à la ligne y compte.
export default function TextAreaField({
  label,
  name,
  rows,
  required,
  hint,
  error,
  defaultValue,
}: TextAreaFieldProps) {
  const fieldId = useId();
  const messageId = `${fieldId}-message`;
  const message = error ?? hint;

  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      {/* aria-describedby fait lire l'aide ou l'erreur avec le champ, par un lecteur d'écran. */}
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        required={required}
        defaultValue={defaultValue}
        aria-invalid={error !== undefined}
        aria-describedby={message === undefined ? undefined : messageId}
        className={styles.textarea}
      />
      {message !== undefined && (
        <p
          id={messageId}
          className={error === undefined ? styles.hint : styles.error}
        >
          {message}
        </p>
      )}
    </div>
  );
}
