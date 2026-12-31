import sharp from 'sharp';

// La qualité du JPEG : l'écart avec le visuel stocké ne se voit pas, même agrandi à 200 %, pour un
// fichier environ huit fois plus léger qu'en PNG.
const JPEG_QUALITY = 90;

// L'image d'un visuel déposé, pour le PDF. PDFKit ne sait pas poser le WebP du stockage : une photo
// devient un JPEG, un visuel aux parties transparentes un PNG, car le JPEG perdrait sa transparence.
export async function pdfImageOf(webp: Buffer): Promise<Buffer> {
  const image = sharp(webp);
  const { hasAlpha } = await image.metadata();
  if (hasAlpha) {
    return image.png().toBuffer();
  }
  return image.jpeg({ quality: JPEG_QUALITY }).toBuffer();
}
