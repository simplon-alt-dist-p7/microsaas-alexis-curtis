'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import Button from '@/components/Button/Button';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { postToApi } from '@/lib/api';
import { fetchCurrentUser } from '@/lib/current-user';
import {
  readThemePreference,
  saveThemePreference,
  THEME_PREFERENCES,
} from '@/lib/theme';
import styles from './Preferences.module.scss';

// Le contenu du panneau des préférences (maquette M11), sous son titre : la langue des
// pages, le thème et, si une session est ouverte, le compte et sa déconnexion.
export default function PreferencesPanel() {
  const t = useTranslations('Preferences');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const languageLabelId = useId();
  // Le thème enregistré, lu une fois, quand le panneau s'ouvre.
  const [savedTheme] = useState(readThemePreference);
  // La personne connectée. Sans session, l'API répond 401 : pas de section « Compte ».
  const currentUser = useQuery({
    queryKey: ['currentUser'],
    queryFn: fetchCurrentUser,
  });
  const signOut = useMutation({
    mutationFn: () => postToApi('/auth/logout', {}),
    onSuccess: () => {
      // Rien de la session ne reste en mémoire : ni le compte, ni les projets.
      queryClient.clear();
      router.push('/login');
    },
  });

  return (
    <>
      {/* Changer de langue, c'est ouvrir la même page dans l'autre langue : des liens. La
          langue en cours n'en est pas un. Chaque langue est écrite dans sa langue, et un
          lecteur d'écran la prononce ainsi (lang). */}
      <nav aria-labelledby={languageLabelId} className={styles.section}>
        <p id={languageLabelId} className={styles.sectionLabel}>
          {t('language')}
        </p>
        <ul className={styles.choices}>
          {routing.locales.map((language) => (
            <li key={language}>
              {language === locale ? (
                <span
                  aria-current="true"
                  lang={language}
                  className={styles.choice}
                >
                  <span className={styles.marker} />
                  {t(`languages.${language}`)}
                </span>
              ) : (
                <Link
                  href={pathname}
                  locale={language}
                  lang={language}
                  className={styles.choice}
                >
                  <span className={styles.marker} />
                  {t(`languages.${language}`)}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <hr className={styles.divider} />
      {/* Un choix unique : des boutons radio, que le clavier parcourt avec les flèches. Le
          thème s'applique dès le choix. */}
      <fieldset className={styles.section}>
        <legend className={styles.sectionLabel}>{t('theme')}</legend>
        <div className={styles.choices}>
          {THEME_PREFERENCES.map((preference) => (
            <label key={preference} className={styles.choice}>
              <input
                type="radio"
                name="theme"
                value={preference}
                defaultChecked={preference === savedTheme}
                onChange={() => saveThemePreference(preference)}
                className={styles.radio}
              />
              <span className={styles.marker} />
              {t(`themes.${preference}`)}
            </label>
          ))}
        </div>
      </fieldset>
      {currentUser.isSuccess && (
        <>
          <hr className={styles.divider} />
          <div className={styles.account}>
            <p className={styles.sectionLabel}>{t('account')}</p>
            <p className={styles.accountName}>{currentUser.data.name}</p>
            <Button
              variant="secondary"
              disabled={signOut.isPending}
              onClick={() => signOut.mutate()}
            >
              {signOut.isPending ? t('signingOut') : t('signOut')}
            </Button>
            {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y
                apparaît. */}
            <p role="alert" className={styles.alert}>
              {signOut.isError && t('signOutFailed')}
            </p>
          </div>
        </>
      )}
    </>
  );
}
