'use client';

import { useTranslations } from 'next-intl';
import EditorStep from '../../EditorStep';
import type { Project } from '../../project';
import styles from './jcard.module.scss';
import JcardPreview from './JcardPreview';

// L'étape 2 de l'éditeur : la J-card du projet (maquettes M06, D04). Pour l'instant, son recto
// tel que le modèle l'a posé, sans réglage.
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
      <figure className={styles.figure}>
        <JcardPreview project={project} />
        <figcaption className={styles.caption}>{t('caption')}</figcaption>
      </figure>
    </div>
  );
}
