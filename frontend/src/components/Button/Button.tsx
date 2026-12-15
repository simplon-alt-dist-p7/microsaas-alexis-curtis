import type { ReactNode } from 'react';
import styles from './Button.module.scss';

type ButtonProps = {
  // primary : l'action principale de l'écran, sur fond moutarde ; secondary : une action
  // d'appoint, au trait.
  variant: 'primary' | 'secondary';
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
};

export default function Button({
  variant,
  type = 'button',
  disabled = false,
  onClick,
  children,
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant]}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
