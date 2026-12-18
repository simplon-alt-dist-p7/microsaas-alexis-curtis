import { useTranslations } from 'next-intl';
import type { Project, Surface } from '../../project';
import {
  foldsMm,
  HUB_HOLE_RADIUS_MM,
  hubHoles,
  JCARD_WIDTH_MM,
  jcardLengthMm,
  jcardPanels,
} from './jcard-shape';
import styles from './jcard.module.scss';
import PreviewElements, {
  MARK_DASHES_MM,
  MARK_OPACITY,
  MARK_STROKE_MM,
} from './PreviewElements';

// Le recto ou le verso de la J-card, dépliée, la façade en haut (SPECS § 2.1), dessiné en SVG :
// son repère compte en millimètres, comme la base et comme le PDF. Le fond prend la couleur
// primaire du projet ; les plis et les trous d'une U-card sont des repères à l'écran.
type JcardPreviewProps = {
  project: Project;
  // la face dessinée : le recto ou le verso
  surface: Extract<Surface, 'jcard_front' | 'jcard_back'>;
};

export default function JcardPreview({
  project,
  surface,
}: Readonly<JcardPreviewProps>) {
  const t = useTranslations('Jcard');
  const panels = jcardPanels(project);
  const lengthMm = jcardLengthMm(project);

  return (
    <svg
      viewBox={`0 0 ${JCARD_WIDTH_MM} ${lengthMm}`}
      role="img"
      aria-label={
        surface === 'jcard_front' ? t('previewLabel') : t('backPreviewLabel')
      }
      className={styles.preview}
    >
      <rect
        width={JCARD_WIDTH_MM}
        height={lengthMm}
        fill={project.colors.primary}
      />
      {foldsMm(panels).map((foldY) => (
        <line
          key={foldY}
          x1={0}
          x2={JCARD_WIDTH_MM}
          y1={foldY}
          y2={foldY}
          stroke={project.colors.secondary}
          strokeOpacity={MARK_OPACITY}
          strokeWidth={MARK_STROKE_MM}
          strokeDasharray={MARK_DASHES_MM}
        />
      ))}
      {hubHoles(panels).map((hole) => (
        <circle
          key={hole.centerXMm}
          cx={hole.centerXMm}
          cy={hole.centerYMm}
          r={HUB_HOLE_RADIUS_MM}
          fill="none"
          stroke={project.colors.secondary}
          strokeOpacity={MARK_OPACITY}
          strokeWidth={MARK_STROKE_MM}
          strokeDasharray={MARK_DASHES_MM}
        />
      ))}
      <PreviewElements project={project} surface={surface} />
    </svg>
  );
}
