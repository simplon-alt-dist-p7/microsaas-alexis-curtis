'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import EditorStep from '../../EditorStep';
import type { ListeningSide, Project } from '../../project';
import Composition from '../jcard/Composition';
import jcardStyles from '../jcard/jcard.module.scss';
import {
  STICKER_OUTLINES,
  STICKER_SURFACES,
  stickerOfSide,
} from './sticker-shape';
import StickerPreview from './StickerPreview';
import StickerSettings from './StickerSettings';

// Les étapes 3 et 4 de l'éditeur : l'étiquette d'une face (maquettes M07, M08, D05, D06). Ses
// éléments se composent avec les mêmes outils que ceux de la J-card ; sa fenêtre et sa couleur de
// fond se règlent dans la colonne de droite.
export default function Sticker({ side }: Readonly<{ side: ListeningSide }>) {
  return (
    <EditorStep step={side === 'A' ? 'sideA' : 'sideB'}>
      {(project) => <ProjectSticker project={project} side={side} />}
    </EditorStep>
  );
}

function ProjectSticker({
  project,
  side,
}: Readonly<{ project: Project; side: ListeningSide }>) {
  const t = useTranslations('Sticker');
  const format = useFormatter();
  const sticker = stickerOfSide(project, side);
  const surface = STICKER_SURFACES[side];
  const outline = STICKER_OUTLINES[sticker.windowShape];
  // le rapport de la largeur à la hauteur, comme pour la J-card
  const aspect = {
    '--jcard-aspect': outline.widthMm / outline.heightMm,
  } as CSSProperties;

  return (
    <Composition
      project={project}
      surface={surface}
      settings={<StickerSettings project={project} side={side} />}
    >
      <figure className={jcardStyles.figure} style={aspect}>
        <StickerPreview project={project} sticker={sticker} />
        <figcaption className={jcardStyles.caption}>
          {t('caption', {
            window: sticker.windowShape,
            width: format.number(outline.widthMm),
            height: format.number(outline.heightMm),
          })}
        </figcaption>
      </figure>
    </Composition>
  );
}
