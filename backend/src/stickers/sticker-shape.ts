// La forme d'une étiquette (RG-23) : sa fenêtre, arrondie ou rectangulaire. La base n'accepte que
// ces deux valeurs (contrainte t_stickers_window_shape_ck).
export const WINDOW_SHAPES = ['round', 'square'] as const;

export type WindowShape = (typeof WINDOW_SHAPES)[number];

export function isWindowShape(value: string): value is WindowShape {
  return WINDOW_SHAPES.some((windowShape) => windowShape === value);
}
