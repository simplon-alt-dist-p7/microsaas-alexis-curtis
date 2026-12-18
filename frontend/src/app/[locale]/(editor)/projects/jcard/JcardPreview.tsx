import { useLocale, useTranslations } from 'next-intl';
import { Fragment, useId } from 'react';
import { libraryNameOf, useLibrary, type LibraryItem } from '../../library';
import { isUploadedVisual, useMyVisuals } from '../../visuals';
import type {
  Palette,
  Project,
  ProjectElement,
  Surface,
  TypeSet,
} from '../../project';
import { placedLinesOf, textStyleOf } from './element-text';
import { type TextLine } from './jcard-layout';
import { linesOfElement } from './jcard-lines';
import {
  foldsMm,
  HUB_HOLE_RADIUS_MM,
  hubHoles,
  JCARD_WIDTH_MM,
  jcardLengthMm,
  jcardPanels,
} from './jcard-shape';
import styles from './jcard.module.scss';
import { fontFamilyOf, measureText, useFontsStatus } from './text-measure';
import { usePrintedTexts } from './usePrintedTexts';

// Les plis et les trous d'une U-card, en tirets de la couleur du texte à demi effacée : des
// repères à l'écran, comme les trous des moyeux d'une étiquette (maquette D05).
const MARK_STROKE_MM = 0.2;
const MARK_DASHES_MM = '1 1';
const MARK_OPACITY = 0.4;

// Une image assombrie garde 60 % de sa luminosité : ce qui est posé dessus reste lisible.
const DARKENED_BRIGHTNESS = 0.6;

// Le cadre de l'élément sélectionné, en tirets plus marqués que les plis.
const SELECTION_STROKE_MM = 0.4;
const SELECTION_DASHES_MM = '1.5 1';

// Le recto ou le verso de la J-card, dépliée, la façade en haut (SPECS § 2.1), dessiné en SVG : son repère
// compte en millimètres, comme la base et comme le PDF. Le fond prend la couleur primaire du
// projet, le texte sa couleur secondaire.
type JcardPreviewProps = {
  project: Project;
  // la face dessinée : le recto ou le verso
  surface: Extract<Surface, 'jcard_front' | 'jcard_back'>;
  // un élément à signaler (pli, zone sûre, texte trop petit) se dessine entouré
  isFlagged: (element: ProjectElement) => boolean;
  selectedNumber: number | null;
  onSelectElement: (elementNumber: number) => void;
};

export default function JcardPreview({
  project,
  surface,
  isFlagged,
  selectedNumber,
  onSelectElement,
}: Readonly<JcardPreviewProps>) {
  const t = useTranslations('Jcard');
  const fontsStatus = useFontsStatus();
  const printed = usePrintedTexts();
  const panels = jcardPanels(project);
  const lengthMm = jcardLengthMm(project);
  const darkenFilterId = useId();
  // les éléments arrivent du fond vers le dessus : chacun se dessine par-dessus les précédents
  const surfaceElements = project.elements.filter(
    (element) => element.surface === surface,
  );
  // la bibliothèque ne se lit que si une image de la face en montre un dessin, mes visuels que si
  // une image en montre un
  const library = useLibrary(
    surfaceElements.some(
      (element) =>
        element.type === 'image' &&
        libraryNameOf(element.visualFile) !== undefined,
    ),
  );
  const visuals = useMyVisuals(
    surfaceElements.some(
      (element) =>
        element.type === 'image' && isUploadedVisual(element.visualFile),
    ),
  );

  return (
    <svg
      viewBox={`0 0 ${JCARD_WIDTH_MM} ${lengthMm}`}
      role="img"
      aria-label={
        surface === 'jcard_front' ? t('previewLabel') : t('backPreviewLabel')
      }
      className={styles.preview}
    >
      <defs>
        <filter id={darkenFilterId}>
          <feComponentTransfer>
            <feFuncR type="linear" slope={DARKENED_BRIGHTNESS} />
            <feFuncG type="linear" slope={DARKENED_BRIGHTNESS} />
            <feFuncB type="linear" slope={DARKENED_BRIGHTNESS} />
          </feComponentTransfer>
        </filter>
      </defs>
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
      {surfaceElements.map((element) => {
        if (element.type === 'image') {
          const name = libraryNameOf(element.visualFile);
          return (
            <ElementImage
              key={element.number}
              element={element}
              item={library.data?.find((item) => item.name === name)}
              url={
                visuals.data?.find(
                  (visual) => visual.visualFile === element.visualFile,
                )?.url
              }
              darkened={element.darkened}
              darkenFilterId={darkenFilterId}
              colors={project.colors}
              isSelected={element.number === selectedNumber}
              isFlagged={isFlagged(element)}
              onSelect={() => onSelectElement(element.number)}
            />
          );
        }
        // Une mesure n'est juste qu'avec les polices chargées : le texte attend leur arrivée.
        return (
          fontsStatus === 'loaded' && (
            <ElementText
              key={element.number}
              element={element}
              lines={linesOfElement(element, project, printed)}
              typeSet={project.typeSet}
              color={project.colors.secondary}
              selectionColor={project.colors.accent}
              isSelected={element.number === selectedNumber}
              isFlagged={isFlagged(element)}
              onSelect={() => onSelectElement(element.number)}
            />
          )
        );
      })}
    </svg>
  );
}

// Le texte d'un élément, dans son cadre et sa rotation. Le titre a la police du titre du jeu
// typographique ; tout le reste, celle de son texte.
type ElementTextProps = {
  element: ProjectElement;
  lines: TextLine[];
  typeSet: TypeSet;
  color: string;
  // le cadre de l'élément sélectionné se dessine dans la couleur d'accent du projet
  selectionColor: string;
  isSelected: boolean;
  isFlagged: boolean;
  onSelect: () => void;
};

function ElementText({
  element,
  lines,
  typeSet,
  color,
  selectionColor,
  isSelected,
  isFlagged,
  onSelect,
}: Readonly<ElementTextProps>) {
  const locale = useLocale();
  const style = textStyleOf(element, typeSet);
  const placedLines = placedLinesOf(element, lines, style, locale, measureText);
  const centerX = element.posXMm + element.widthMm / 2;
  const centerY = element.posYMm + element.heightMm / 2;

  return (
    // Un clic sur l'élément le sélectionne : un raccourci de la souris et du doigt. Le clavier et
    // les lecteurs d'écran passent par la liste des éléments, dont chaque ligne est un bouton.
    <g
      transform={`rotate(${element.rotationDegrees} ${centerX} ${centerY})`}
      fill={color}
      fontFamily={fontFamilyOf(style)}
      fontWeight={style.fontWeight}
      onClick={onSelect}
      className={styles.previewElement}
    >
      {/* le cadre entier se touche, pas seulement les lettres */}
      <rect
        x={element.posXMm}
        y={element.posYMm}
        width={element.widthMm}
        height={element.heightMm}
        fill="transparent"
      />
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
      <ElementFrames
        element={element}
        color={color}
        selectionColor={selectionColor}
        isSelected={isSelected}
        isFlagged={isFlagged}
      />
    </g>
  );
}

// Les cadres d'un élément : signalé, entouré en tirets rouges sur un trait de la couleur du texte ;
// sélectionné, en tirets de la couleur d'accent du projet.
type ElementFramesProps = {
  element: ProjectElement;
  color: string;
  selectionColor: string;
  isSelected: boolean;
  isFlagged: boolean;
};

function ElementFrames({
  element,
  color,
  selectionColor,
  isSelected,
  isFlagged,
}: Readonly<ElementFramesProps>) {
  return (
    <>
      {/* un élément à signaler, entouré de la couleur des alertes, s'il n'est pas sélectionné */}
      {isFlagged && !isSelected && (
        <>
          <rect
            x={element.posXMm}
            y={element.posYMm}
            width={element.widthMm}
            height={element.heightMm}
            stroke={color}
            className={styles.flaggedHalo}
          />
          <rect
            x={element.posXMm}
            y={element.posYMm}
            width={element.widthMm}
            height={element.heightMm}
            className={styles.flaggedFrame}
          />
        </>
      )}
      {isSelected && (
        <rect
          x={element.posXMm}
          y={element.posYMm}
          width={element.widthMm}
          height={element.heightMm}
          fill="none"
          stroke={selectionColor}
          strokeWidth={SELECTION_STROKE_MM}
          strokeDasharray={SELECTION_DASHES_MM}
        />
      )}
    </>
  );
}

// Une image, dans son cadre et sa rotation. Un dessin de la bibliothèque se peint dans la couleur
// de la palette qu'il demande, un visuel déposé se lit par son lien ; l'un et l'autre s'étirent à
// la taille du cadre, et passent par le filtre de l'aperçu quand l'image est assombrie. Ils
// apparaissent une fois la bibliothèque ou mes visuels lus.
type ElementImageProps = {
  element: ProjectElement;
  item: LibraryItem | undefined;
  url: string | undefined;
  darkened: boolean;
  darkenFilterId: string;
  colors: Palette;
  isSelected: boolean;
  isFlagged: boolean;
  onSelect: () => void;
};

function ElementImage({
  element,
  item,
  url,
  darkened,
  darkenFilterId,
  colors,
  isSelected,
  isFlagged,
  onSelect,
}: Readonly<ElementImageProps>) {
  const centerX = element.posXMm + element.widthMm / 2;
  const centerY = element.posYMm + element.heightMm / 2;

  return (
    <g
      transform={`rotate(${element.rotationDegrees} ${centerX} ${centerY})`}
      onClick={onSelect}
      className={styles.previewElement}
    >
      {/* le cadre entier se touche, pas seulement le dessin */}
      <rect
        x={element.posXMm}
        y={element.posYMm}
        width={element.widthMm}
        height={element.heightMm}
        fill="transparent"
      />
      <g filter={darkened ? `url(#${darkenFilterId})` : undefined}>
        {item !== undefined && (
          <svg
            x={element.posXMm}
            y={element.posYMm}
            width={element.widthMm}
            height={element.heightMm}
            viewBox={`0 0 ${item.widthMm} ${item.heightMm}`}
            preserveAspectRatio="none"
          >
            <path d={item.path} fillRule="evenodd" fill={colors[item.color]} />
          </svg>
        )}
        {url !== undefined && (
          <image
            href={url}
            x={element.posXMm}
            y={element.posYMm}
            width={element.widthMm}
            height={element.heightMm}
            preserveAspectRatio="none"
          />
        )}
      </g>
      <ElementFrames
        element={element}
        color={colors.secondary}
        selectionColor={colors.accent}
        isSelected={isSelected}
        isFlagged={isFlagged}
      />
    </g>
  );
}
