import { vi } from 'vitest';

// jsdom n'a pas de matchMedia : une doublure qui dit si l'écran est large, comme la condition
// @media du grand écran. Elle ne prévient d'aucun changement : la largeur reste celle du test.
export function stubScreen(isDesktop: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isDesktop,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}
