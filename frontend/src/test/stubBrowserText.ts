import { vi } from 'vitest';

// jsdom n'a ni canvas ni API des polices : deux doublures d'API du navigateur. Le canvas mesure
// comme une police à chasse fixe, et les polices sont chargées.
export function stubBrowserText(): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    font: '',
    measureText: (text: string) => ({ width: [...text].length * 60 }),
  } as unknown as CanvasRenderingContext2D);
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: {
      status: 'loaded',
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    },
  });
}
