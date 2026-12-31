import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { pdfImageOf } from './pdf-image.js';

// Un visuel tel que le stockage le garde, en WebP : opaque (1) comme une photo, ou transparent.
function storedVisual(opacity: number): Promise<Buffer> {
  return sharp({
    create: {
      width: 600,
      height: 400,
      channels: 4,
      background: { r: 184, g: 18, b: 17, alpha: opacity },
    },
  })
    .webp()
    .toBuffer();
}

describe('L’image d’un visuel déposé dans le PDF', () => {
  it('est un JPEG de même définition pour une photo', async () => {
    const photo = await storedVisual(1);

    const image = await sharp(await pdfImageOf(photo)).metadata();

    expect(image).toMatchObject({ format: 'jpeg', width: 600, height: 400 });
  });

  it('est un PNG, qui garde la transparence, pour un visuel transparent', async () => {
    const badge = await storedVisual(0.5);

    const image = await sharp(await pdfImageOf(badge)).metadata();

    expect(image).toMatchObject({
      format: 'png',
      hasAlpha: true,
      width: 600,
      height: 400,
    });
  });
});
