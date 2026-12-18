'use client';

import { useTranslations } from 'next-intl';
import EditorStep from '../../EditorStep';
import type { Project } from '../../project';
import styles from './jcard.module.scss';
import JcardPreview from './JcardPreview';
import JcardSettings from './JcardSettings';

// L'étape 2 de l'éditeur : la J-card du projet (maquettes M06, D04). Son recto, et la colonne
// des réglages de l'objet.
export default function Jcard() {
  return (
    <EditorStep step="jcard">
      {(project) => <ProjectJcard project={project} />}
    </EditorStep>
  );
}

function ProjectJcard({ project }: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');

  return (
    <div className={styles.layout}>
      <div className={styles.previewArea}>
        <figure className={styles.figure}>
          <JcardPreview project={project} />
          <figcaption className={styles.caption}>{t('caption')}</figcaption>
        </figure>
      </div>
      <JcardSettings project={project} />
    </div>
  );
}
