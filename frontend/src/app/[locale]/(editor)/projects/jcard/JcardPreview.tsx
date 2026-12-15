import { useLocale, useTranslations } from 'next-intl';
import { Fragment } from 'react';
import type { Project, ProjectElement } from '../../project';
import { DARK_TYPE_SET, layoutLines, type TextLine } from './jcard-layout';
import { linesOf, type PrintedTexts } from './jcard-lines';
import styles from './jcard.module.scss';
import { fontFamilyOf, measureText, useFontsStatus } from './text-measure';

// La J-card d'un nouveau projet, dépliée, la façade en haut (SPECS § 2.1) : 101,5 mm de large ;
// la façade (65 mm), le dos (12,5 mm) et le rabat standard (26,5 mm), soit 104 mm de haut.
const JCARD_WIDTH_MM = 101.5;
const JCARD_LENGTH_MM = 104;
const FOLDS_MM = [65, 77.5];

// Les plis, en tirets de la couleur du texte à demi effacée : un repère à l'écran.
const FOLD_STROKE_MM = 0.2;
const FOLD_DASHES_MM = '1 1';
const FOLD_OPACITY = 0.4;

// Le recto de la J-card, dessiné en SVG : son repère compte en millimètres, comme la base et
// comme le PDF. Le fond prend la couleur primaire du projet, le texte sa couleur secondaire.
export default function JcardPreview({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const fontsStatus = useFontsStatus();
  const printed: PrintedTexts = {
    sideHeading: (side) => t('printed.sideHeading', { side }),
    sideDuration: (trackCount, duration) =>
      t('printed.sideDuration', { count: trackCount, duration }),
  };
  // les éléments arrivent du fond vers le dessus : chacun se dessine par-dessus les précédents
  const frontElements = project.elements.filter(
    (element) => element.surface === 'jcard_front',
  );

  return (
    <svg
      viewBox={`0 0 ${JCARD_WIDTH_MM} ${JCARD_LENGTH_MM}`}
      role="img"
      aria-label={t('previewLabel')}
      className={styles.preview}
    >
      <rect
        width={JCARD_WIDTH_MM}
        height={JCARD_LENGTH_MM}
        fill={project.colors.primary}
      />
      {FOLDS_MM.map((foldY) => (
        <line
          key={foldY}
          x1={0}
          x2={JCARD_WIDTH_MM}
          y1={foldY}
          y2={foldY}
          stroke={project.colors.secondary}
          strokeOpacity={FOLD_OPACITY}
          strokeWidth={FOLD_STROKE_MM}
          strokeDasharray={FOLD_DASHES_MM}
        />
      ))}
      {/* Une mesure n'est juste qu'avec les polices chargées : le texte attend leur arrivée. */}
      {fontsStatus === 'loaded' &&
        frontElements.map((element) => (
          <ElementText
            key={element.number}
            element={element}
            lines={linesOf(element.displayedData, project, printed)}
            color={project.colors.secondary}
          />
        ))}
    </svg>
  );
}

// Le texte d'un élément, dans son cadre et sa rotation. Le titre a la police du titre ; tout le
// reste, celle du texte.
function ElementText({
  element,
  lines,
  color,
}: Readonly<{ element: ProjectElement; lines: TextLine[]; color: string }>) {
  const locale = useLocale();
  const style =
    element.displayedData === 'title'
      ? DARK_TYPE_SET.title
      : DARK_TYPE_SET.text;
  // le jeu Sombre écrit tout en capitales ; la mesure porte sur le texte tel qu'il s'affiche
  const capitalLines = lines.map((line) => ({
    key: line.key,
    start: line.start.toLocaleUpperCase(locale),
    end: line.end === null ? null : line.end.toLocaleUpperCase(locale),
  }));
  const placedLines = layoutLines(element, capitalLines, style, measureText);
  const centerX = element.posXMm + element.widthMm / 2;
  const centerY = element.posYMm + element.heightMm / 2;

  return (
    <g
      transform={`rotate(${element.rotationDegrees} ${centerX} ${centerY})`}
      fill={color}
      fontFamily={fontFamilyOf(style)}
      fontWeight={style.fontWeight}
    >
      {placedLines.map((line) => (
        <Fragment key={line.key}>
          <text
            x={line.start.x}
            y={line.baseline}
            fontSize={line.size}
            letterSpacing={line.letterSpacing}
          >
            {line.start.text}
          </text>
          {line.end !== null && (
            <text
              x={line.end.x}
              y={line.baseline}
              fontSize={line.size}
              letterSpacing={line.letterSpacing}
            >
              {line.end.text}
            </text>
          )}
        </Fragment>
      ))}
    </g>
  );
}
