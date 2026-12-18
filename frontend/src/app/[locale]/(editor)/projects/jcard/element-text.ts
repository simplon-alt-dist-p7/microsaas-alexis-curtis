import type { ProjectElement } from '../../project';
import {
  DARK_TYPE_SET,
  layoutLines,
  type MeasureText,
  type PlacedLine,
  type TextLine,
  type TextStyle,
} from './jcard-layout';

// 5 pt en millimètres (1 pt = 1/72"), le minimum courant des petites mentions : un texte imprimé
// plus petit se lit mal (SPECS § 2.2).
export const MIN_PRINTED_TEXT_SIZE_MM = (5 * 25.4) / 72;

// La police d'un élément : celle du titre pour un bloc titre, celle du texte pour les autres
// blocs et pour un texte libre.
export function textStyleOf(element: ProjectElement): TextStyle {
  const isTitle =
    element.type === 'linked_block' && element.displayedData === 'title';
  return isTitle ? DARK_TYPE_SET.title : DARK_TYPE_SET.text;
}

// Les lignes d'un élément, placées dans son cadre telles qu'elles s'impriment : le jeu Sombre écrit
// tout en capitales, et la mesure porte sur le texte tel qu'il s'affiche.
export function placedLinesOf(
  element: ProjectElement,
  lines: TextLine[],
  locale: string,
  measure: MeasureText,
): PlacedLine[] {
  const capitalLines = lines.map((line) => ({
    key: line.key,
    start: line.start.toLocaleUpperCase(locale),
    end: line.end === null ? null : line.end.toLocaleUpperCase(locale),
  }));
  return layoutLines(element, capitalLines, textStyleOf(element), measure);
}

// Un texte dont une ligne s'imprimerait en moins de 5 pt.
export function isTextTooSmall(placedLines: PlacedLine[]): boolean {
  return placedLines.some((line) => line.size < MIN_PRINTED_TEXT_SIZE_MM);
}
