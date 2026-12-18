import type { ProjectElement, TypeSet } from '../../project';
import {
  layoutLines,
  TYPE_SET_STYLES,
  type MeasureText,
  type PlacedLine,
  type TextLine,
  type TextStyle,
} from './jcard-layout';

// 5 pt en millimètres (1 pt = 1/72"), le minimum courant des petites mentions : un texte imprimé
// plus petit se lit mal (SPECS § 2.2).
export const MIN_PRINTED_TEXT_SIZE_MM = (5 * 25.4) / 72;

// Le style d'un élément dans le jeu typographique du projet : celui du titre pour un bloc titre,
// celui du texte pour les autres blocs et pour un texte libre.
export function textStyleOf(
  element: ProjectElement,
  typeSet: TypeSet,
): TextStyle {
  const isTitle =
    element.type === 'linked_block' && element.displayedData === 'title';
  const styles = TYPE_SET_STYLES[typeSet];
  return isTitle ? styles.title : styles.text;
}

// Les lignes d'un élément, placées dans son cadre telles qu'elles s'impriment : en capitales si le
// style l'écrit ainsi, et la mesure porte sur le texte tel qu'il s'affiche.
export function placedLinesOf(
  element: ProjectElement,
  lines: TextLine[],
  style: TextStyle,
  locale: string,
  measure: MeasureText,
): PlacedLine[] {
  if (!style.uppercase) {
    return layoutLines(element, lines, style, measure);
  }
  const capitalLines = lines.map((line) => ({
    key: line.key,
    start: line.start.toLocaleUpperCase(locale),
    end: line.end === null ? null : line.end.toLocaleUpperCase(locale),
  }));
  return layoutLines(element, capitalLines, style, measure);
}

// Un texte dont une ligne s'imprimerait en moins de 5 pt.
export function isTextTooSmall(placedLines: PlacedLine[]): boolean {
  return placedLines.some((line) => line.size < MIN_PRINTED_TEXT_SIZE_MM);
}
