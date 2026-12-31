import type { ReactNode } from 'react';
import styles from './Button.module.scss';

type ButtonProps = {
  // primary : l'action principale de l'écran, sur fond moutarde ; secondary : une action
  // d'appoint, au trait ; ghost : une action discrète, sans fond ni trait (« + Ajouter un
  // titre »).
  variant: 'primary' | 'secondary' | 'ghost';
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
