import { useId } from 'react';
import styles from './TextField.module.scss';

type TextFieldProps = {
  label: string;
  name: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  // Aide affichée sous le champ ; un message d'erreur la remplace.
  hint?: string;
  error?: string;
};

export default function TextField({
  label,
  name,
  type,
  autoComplete,
  hint,
  error,
}: TextFieldProps) {
  const inputId = useId();
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      {/* aria-describedby fait lire l'aide ou l'erreur avec le champ, par un lecteur d'écran. */}
      <input
        id={inputId}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        aria-invalid={error !== undefined}
        aria-describedby={message === undefined ? undefined : messageId}
        className={styles.input}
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
