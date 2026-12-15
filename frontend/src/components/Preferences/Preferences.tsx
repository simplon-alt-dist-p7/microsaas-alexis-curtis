'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useId, useRef, useState, type MouseEvent } from 'react';
import styles from './Preferences.module.scss';
import PreferencesPanel from './PreferencesPanel';

// Le bouton des préférences, dans toutes les barres (maquette M11), et son panneau.
// Le panneau est une fenêtre modale (<dialog>) : tant qu'il est ouvert, le focus reste
// dedans et la page sous le voile est inerte. Échap le ferme, et le navigateur rend alors
// le focus au bouton (ARCHITECTURE § 7).
export default function Preferences() {
  const t = useTranslations('Preferences');
  const locale = useLocale();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Le contenu n'existe que panneau ouvert : il relit alors le thème enregistré.
  const [isOpen, setIsOpen] = useState(false);

  function openPanel(): void {
    setIsOpen(true);
    dialogRef.current?.showModal();
  }

  // Un toucher sur le voile ferme le panneau : le clic vise alors la fenêtre elle-même,
  // et non son contenu, qui la remplit.
  function closeOnBackdropClick(event: MouseEvent<HTMLDialogElement>): void {
    if (event.target === event.currentTarget) {
      event.currentTarget.close();
    }
  }

  return (
    <>
      <button type="button" onClick={openPanel} className={styles.button}>
        <span className={styles.themeGlyph} />
        {/* « Préférences fr » pour un lecteur d'écran ; seul le code de la langue se voit. */}
        <span className={styles.label}>{t('title')}</span> {locale}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className={styles.panel}
        onClick={closeOnBackdropClick}
        onClose={() => setIsOpen(false)}
      >
        <div className={styles.content}>
          <p id={titleId} className={styles.title}>
            {t('title')}
          </p>
          {isOpen && <PreferencesPanel />}
        </div>
      </dialog>
    </>
  );
}
