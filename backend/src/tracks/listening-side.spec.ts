import { describe, expect, it } from 'vitest';
import { isListeningSide } from './listening-side.js';

describe("Les faces d'écoute", () => {
  it('reconnaît la face A et la face B', () => {
    expect(isListeningSide('A')).toBe(true);
    expect(isListeningSide('B')).toBe(true);
  });

  it('refuse toute autre valeur', () => {
    expect(isListeningSide('C')).toBe(false);
    expect(isListeningSide('a')).toBe(false);
  });
});
