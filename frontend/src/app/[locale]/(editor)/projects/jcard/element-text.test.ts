import { describe, expect, it } from 'vitest';
import { NUIT_BLANCHE } from '../../fixtures';
import type { ProjectElement } from '../../project';
import {
  isTextTooSmall,
  MIN_PRINTED_TEXT_SIZE_MM,
  textStyleOf,
} from './element-text';
import { DARK_TYPE_SET, type PlacedLine } from './jcard-layout';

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

  it('prend la police du titre pour un bloc titre, celle du texte sinon', () => {
    const [frontTitle, duration] = NUIT_BLANCHE.elements;
    const text: ProjectElement = {
      ...frontTitle,
      type: 'text',
      content: 'Pour Théo',
    };

    expect(textStyleOf(frontTitle)).toBe(DARK_TYPE_SET.title);
    expect(textStyleOf(duration)).toBe(DARK_TYPE_SET.text);
    expect(textStyleOf(text)).toBe(DARK_TYPE_SET.text);
  });
});
