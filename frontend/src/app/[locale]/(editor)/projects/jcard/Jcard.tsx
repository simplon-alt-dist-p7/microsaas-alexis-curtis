'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import EditorStep from '../../EditorStep';
import type { Project } from '../../project';
import styles from './jcard.module.scss';
import { JCARD_WIDTH_MM, jcardLengthMm } from './jcard-shape';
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
  const format = useFormatter();
  const lengthMm = jcardLengthMm(project);
  // le rapport de la largeur à la longueur : sur un grand écran, la J-card tient dans la
  // hauteur de l'écran, quel que soit son nombre de volets
  const aspect = {
    '--jcard-aspect': JCARD_WIDTH_MM / lengthMm,
  } as CSSProperties;

  return (
    <div className={styles.layout}>
      <div className={styles.previewArea}>
        <figure className={styles.figure} style={aspect}>
          <JcardPreview project={project} />
          <figcaption className={styles.caption}>
            {t('caption', {
              insert: project.insertType,
              width: format.number(JCARD_WIDTH_MM),
              length: format.number(lengthMm, { maximumFractionDigits: 1 }),
              panelCount: project.panelCount,
            })}
          </figcaption>
        </figure>
      </div>
      <JcardSettings project={project} />
    </div>
  );
}
