import { useId, type Ref } from 'react';
import styles from './TextField.module.scss';

type TextFieldProps = {
  label: string;
  name: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  // Aide affichée sous le champ ; un message d'erreur la remplace.
  hint?: string;
  error?: string;
  // Un exemple de saisie dans le champ vide (« 4:23 ») : il ne remplace jamais le libellé.
  placeholder?: string;
  // La valeur de départ d'un champ à modifier, que l'utilisateur change ensuite librement.
  defaultValue?: string;
  // Le clavier d'un téléphone : des chiffres et une virgule pour une cote.
  inputMode?: 'decimal';
  // Pour donner le focus au champ ; React 19 passe ref comme une autre prop.
  ref?: Ref<HTMLInputElement>;
};

export default function TextField({
  label,
  name,
  type,
  autoComplete,
  hint,
  error,
  placeholder,
  defaultValue,
  inputMode,
  ref,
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
        placeholder={placeholder}
        defaultValue={defaultValue}
        inputMode={inputMode}
        ref={ref}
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
