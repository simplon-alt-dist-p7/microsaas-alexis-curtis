import { useTranslations } from 'next-intl';
import { useId } from 'react';
import type { Project, ProjectSticker } from '../../project';
import PreviewElements, {
  MARK_DASHES_MM,
  MARK_OPACITY,
  MARK_STROKE_MM,
} from '../jcard/PreviewElements';
import { paletteOfSurface } from '../jcard/palettes';
import styles from './sticker.module.scss';
import { STICKER_OUTLINES, STICKER_SURFACES } from './sticker-shape';

type StickerPreviewProps = {
  project: Project;
  sticker: ProjectSticker;
};

// L'étiquette d'une face, à plat, dessinée en SVG en millimètres comme la J-card : son fond aux
// coins arrondis, percé de sa fenêtre, puis ses éléments. La fenêtre se redessine en tirets
// par-dessus : un repère à l'écran, qu'aucun élément ne cache.
export default function StickerPreview({
  project,
  sticker,
}: Readonly<StickerPreviewProps>) {
  const t = useTranslations('Sticker');
  const windowMaskId = useId();
  const outline = STICKER_OUTLINES[sticker.windowShape];
  const stickerWindow = outline.window;
  const colors = paletteOfSurface(project, STICKER_SURFACES[sticker.side]);

  return (
    <svg
      viewBox={`0 0 ${outline.widthMm} ${outline.heightMm}`}
      role="img"
      aria-label={t('previewLabel', { side: sticker.side })}
      className={styles.preview}
    >
      <defs>
        {/* la fenêtre est découpée : le noir du masque efface le fond de l'étiquette */}
        <mask id={windowMaskId}>
          <rect
            width={outline.widthMm}
            height={outline.heightMm}
            rx={outline.cornerRadiusMm}
            fill="white"
          />
          <rect
            x={stickerWindow.leftMm}
            y={stickerWindow.topMm}
            width={stickerWindow.widthMm}
            height={stickerWindow.heightMm}
            rx={stickerWindow.radiusXMm}
            ry={stickerWindow.radiusYMm}
            fill="black"
          />
        </mask>
      </defs>
      <rect
        width={outline.widthMm}
        height={outline.heightMm}
        rx={outline.cornerRadiusMm}
        fill={sticker.backgroundColor}
        mask={`url(#${windowMaskId})`}
      />
      <PreviewElements
        project={project}
        surface={STICKER_SURFACES[sticker.side]}
      />
      <rect
        x={stickerWindow.leftMm}
        y={stickerWindow.topMm}
        width={stickerWindow.widthMm}
        height={stickerWindow.heightMm}
        rx={stickerWindow.radiusXMm}
        ry={stickerWindow.radiusYMm}
        fill="none"
        stroke={colors.secondary}
        strokeOpacity={MARK_OPACITY}
        strokeWidth={MARK_STROKE_MM}
        strokeDasharray={MARK_DASHES_MM}
        pointerEvents="none"
      />
      <rect
        width={outline.widthMm}
        height={outline.heightMm}
        rx={outline.cornerRadiusMm}
        className={styles.edge}
      />
    </svg>
  );
}
