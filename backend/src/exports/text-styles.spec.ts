import PDFDocument from 'pdfkit';
import { describe, expect, it } from 'vitest';
import { TYPE_SET_STYLES } from './text-styles.js';

const FONTS_DIRECTORY = new URL('../../fonts/', import.meta.url);

describe('Les polices des trois jeux', () => {
  it('se chargent dans PDFKit, chacune à son instance', () => {
    for (const [typeSet, styles] of Object.entries(TYPE_SET_STYLES)) {
      for (const style of [styles.title, styles.text]) {
        const document = new PDFDocument();
        const file = new URL(style.fontFile, FONTS_DIRECTORY).pathname;
        document.registerFont(
          'essai',
          decodeURIComponent(file),
          style.fontInstance ?? undefined,
        );

        const width = document.font('essai').fontSize(1).widthOfString('NUIT');

        expect(width, `${typeSet} ${style.fontFile}`).toBeGreaterThan(0);
      }
    }
  });

  it('prennent la graisse demandée dans une police variable : l’ExtraBold d’Inter est plus large que son Regular', () => {
    const file = decodeURIComponent(
      new URL(TYPE_SET_STYLES.dark.title.fontFile, FONTS_DIRECTORY).pathname,
    );

    // un document par instance : PDFKit range ses polices par nom PostScript, que les instances
    // d'une police variable partagent
    const widthAt = (instance: string): number => {
      const document = new PDFDocument();
      document.registerFont('essai', file, instance);
      return document.font('essai').fontSize(1).widthOfString('NUIT BLANCHE');
    };

    // 7,541 em, la largeur que mesure fontTools pour l'instance ExtraBold
    expect(widthAt('ExtraBold')).toBeCloseTo(7.541, 3);
    expect(widthAt('ExtraBold')).toBeGreaterThan(widthAt('Regular'));
  });
});
