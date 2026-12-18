import { describe, expect, it } from 'vitest';
import { NUIT_BLANCHE } from '../../fixtures';
import type { ProjectElement, TypeSet } from '../../project';
import {
  isTextTooSmall,
  MIN_PRINTED_TEXT_SIZE_MM,
  placedLinesOf,
  textStyleOf,
} from './element-text';
import {
  TYPE_SET_STYLES,
  type MeasureText,
  type PlacedLine,
} from './jcard-layout';

// Une police à chasse fixe : chaque caractère fait 0,6 de la taille.
const measureMonospace: MeasureText = (text) => [...text].length * 0.6;

// Une ligne placée de cette taille, en millimètres.
function lineOfSize(size: number): PlacedLine {
  return {
    key: 'line-0',
    start: { text: 'FACE A', x: 0 },
    end: null,
    baseline: 0,
    size,
    letterSpacing: 0,
  };
}

describe('Un texte imprimé', () => {
  it('est trop petit sous 5 pt (1,76 mm), et lisible à partir de 5 pt', () => {
    expect(MIN_PRINTED_TEXT_SIZE_MM).toBeCloseTo(1.7639, 4);
    expect(isTextTooSmall([lineOfSize(2.06), lineOfSize(1.7)])).toBe(true);
    expect(isTextTooSmall([lineOfSize(1.77)])).toBe(false);
  });

  it('n’a rien à signaler quand il n’imprime aucune ligne', () => {
    expect(isTextTooSmall([])).toBe(false);
  });

  it('prend la police du titre du jeu pour un bloc titre, celle de son texte sinon', () => {
    const [frontTitle, duration] = NUIT_BLANCHE.elements;
    const text: ProjectElement = {
      ...frontTitle,
      type: 'text',
      content: 'Pour Théo',
    };

    expect(textStyleOf(frontTitle, 'dark')).toBe(TYPE_SET_STYLES.dark.title);
    expect(textStyleOf(frontTitle, 'white')).toBe(TYPE_SET_STYLES.white.title);
    expect(textStyleOf(duration, 'vermilion')).toBe(
      TYPE_SET_STYLES.vermilion.text,
    );
    expect(textStyleOf(text, 'white')).toBe(TYPE_SET_STYLES.white.text);
  });

  it('écrit en capitales selon le jeu : tout en Sombre, le titre en Vermillon, rien en Blanc', () => {
    const [frontTitle, duration] = NUIT_BLANCHE.elements;
    const lines = [{ key: 'line-0', start: 'Nuit blanche', end: null }];

    function printed(element: ProjectElement, typeSet: TypeSet): string {
      const style = textStyleOf(element, typeSet);
      const [line] = placedLinesOf(
        element,
        lines,
        style,
        'fr',
        measureMonospace,
      );
      return line.start.text;
    }

    expect(printed(frontTitle, 'dark')).toBe('NUIT BLANCHE');
    expect(printed(duration, 'dark')).toBe('NUIT BLANCHE');
    expect(printed(frontTitle, 'vermilion')).toBe('NUIT BLANCHE');
    expect(printed(duration, 'vermilion')).toBe('Nuit blanche');
    expect(printed(frontTitle, 'white')).toBe('Nuit blanche');
    expect(printed(duration, 'white')).toBe('Nuit blanche');
  });
});
