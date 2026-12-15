import { useTranslations } from 'next-intl';
import styles from './SkipLink.module.scss';

// Premier lien de chaque page : au clavier, il mène droit au contenu principal
// (<main id="main">) sans traverser la navigation.
export default function SkipLink() {
  const t = useTranslations('SkipLink');

  return (
    <a href="#main" className={styles.skipLink}>
      {t('label')}
    </a>
  );
}
