'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState, type CSSProperties } from 'react';
import EditorStep from '../../EditorStep';
import type { Project } from '../../project';
import Composition from './Composition';
import styles from './jcard.module.scss';
import { JCARD_WIDTH_MM, jcardLengthMm } from './jcard-shape';
import JcardPreview from './JcardPreview';
import JcardSettings from './JcardSettings';
import SurfaceToggle, { type JcardSurface } from './SurfaceToggle';

// L'étape 2 de l'éditeur : la J-card du projet (maquettes M06, D04). Son recto et son verso, leurs
// éléments et les réglages de l'objet.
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
  // la face affichée : le recto et le verso se composent séparément
  const [surface, setSurface] = useState<JcardSurface>('jcard_front');
  const lengthMm = jcardLengthMm(project);
  // le rapport de la largeur à la longueur : sur un grand écran, la J-card tient dans la
  // hauteur de l'écran, quel que soit son nombre de volets
  const aspect = {
    '--jcard-aspect': JCARD_WIDTH_MM / lengthMm,
  } as CSSProperties;

  return (
    <Composition
      project={project}
      surface={surface}
      toggle={<SurfaceToggle surface={surface} onChange={setSurface} />}
      settings={<JcardSettings project={project} />}
    >
      <figure className={styles.figure} style={aspect}>
        <JcardPreview project={project} surface={surface} />
        <figcaption className={styles.caption}>
          {t('caption', {
            insert: project.insertType,
            width: format.number(JCARD_WIDTH_MM),
            length: format.number(lengthMm, { maximumFractionDigits: 1 }),
            panelCount: project.panelCount,
          })}
        </figcaption>
      </figure>
    </Composition>
  );
}
