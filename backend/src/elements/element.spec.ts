import { describe, expect, it } from 'vitest';
import {
  Image,
  LinkedBlock,
  roundToHundredthMm,
  Text,
  type Surface,
} from './element.js';

// Un bloc titre posé sur cet emplacement, à cette ordonnée.
function titleBlockAt(surface: Surface, posYMm: number): LinkedBlock {
  return new LinkedBlock(
    {
      number: 1,
      surface,
      posXMm: 5.9,
      posYMm,
      widthMm: 89.6,
      heightMm: 9,
      rotationDegrees: 0,
      stackRank: 1,
    },
    'title',
  );
}

describe('Un élément', () => {
  it('se déplace', () => {
    const element = titleBlockAt('jcard_front', 30);

    element.moveTo(10, 40);

    expect(element.posXMm).toBe(10);
    expect(element.posYMm).toBe(40);
  });

  it('refuse une position hors de son emplacement, sans bouger', () => {
    const element = titleBlockAt('jcard_front', 30);

    expect(() => element.moveTo(5.9, -1)).toThrow(RangeError);
    expect(element.posYMm).toBe(30);
  });

  it('se redimensionne', () => {
    const element = titleBlockAt('jcard_front', 30);

    element.resizeTo(50, 12);

    expect(element.widthMm).toBe(50);
    expect(element.heightMm).toBe(12);
  });

  it('refuse une taille nulle, sans changer', () => {
    const element = titleBlockAt('jcard_front', 30);

    expect(() => element.resizeTo(0, 12)).toThrow(RangeError);
    expect(element.widthMm).toBe(89.6);
  });

  it('pivote', () => {
    const element = titleBlockAt('jcard_front', 30);

    element.rotateTo(270);

    expect(element.rotationDegrees).toBe(270);
  });

  it('refuse une rotation hors de 0 à 360°, sans pivoter', () => {
    const element = titleBlockAt('jcard_front', 30);

    expect(() => element.rotateTo(360)).toThrow(RangeError);
    expect(() => element.rotateTo(-90)).toThrow(RangeError);
    expect(element.rotationDegrees).toBe(0);
  });

  it('change de rang d’empilement, jamais sous le premier', () => {
    const element = titleBlockAt('jcard_front', 30);

    element.changeStackRank(3);

    expect(element.stackRank).toBe(3);
    expect(() => element.changeStackRank(0)).toThrow(RangeError);
  });

  it('sait s’il est sur la J-card, au recto ou au verso, ou sur une étiquette', () => {
    expect(titleBlockAt('jcard_front', 30).isOnJcard()).toBe(true);
    expect(titleBlockAt('jcard_back', 30).isOnJcard()).toBe(true);
    expect(titleBlockAt('label_a', 10).isOnJcard()).toBe(false);
  });
});

describe('Une cote', () => {
  it('se garde au centième de millimètre, comme en base', () => {
    expect(roundToHundredthMm(155.2375)).toBe(155.24);
    expect(roundToHundredthMm(30.0025)).toBe(30);
  });

  it('ne devient pas négative pour un écart de calcul', () => {
    expect(roundToHundredthMm(63.41 - 63.4125)).toBe(0);
  });
});

describe('Une image', () => {
  // Une étoile de la bibliothèque, posée au recto.
  function starImage(): Image {
    return new Image(
      {
        number: 7,
        surface: 'jcard_front',
        posXMm: 40,
        posYMm: 20,
        widthMm: 20,
        heightMm: 19.02,
        rotationDegrees: 0,
        stackRank: 7,
      },
      'library/star',
      false,
    );
  }

  it('donne sa nature, son visuel et s’il est assombri', () => {
    expect(starImage().natureValues()).toEqual({
      type: 'image',
      visualFile: 'library/star',
      darkened: false,
    });
  });

  // Un visuel déposé de cette définition, dans un cadre de cette taille.
  function uploadedImage(
    [widthPx, heightPx]: [number, number],
    [widthMm, heightMm]: [number, number],
  ): Image {
    return new Image(
      {
        number: 7,
        surface: 'jcard_front',
        posXMm: 0,
        posYMm: 0,
        widthMm,
        heightMm,
        rotationDegrees: 0,
        stackRank: 7,
      },
      `visuals/7/2f1c9a3e-5b7d-4e2a-9c1b-0d3e5f7a9b1c-${widthPx}x${heightPx}.webp`,
      false,
    );
  }

  it('signale un visuel déposé imprimé sous 300 dpi, sur sa largeur ou sur sa hauteur', () => {
    // 101,5 mm font 3,996 pouces : 1 198 px y donnent 299,8 dpi, 1 199 px 300,05 dpi
    expect(uploadedImage([1198, 768], [101.5, 65]).isLowResolution()).toBe(
      true,
    );
    expect(uploadedImage([1199, 768], [101.5, 65]).isLowResolution()).toBe(
      false,
    );
    // 65 mm font 2,559 pouces : 767 px y donnent 299,7 dpi
    expect(uploadedImage([1199, 767], [101.5, 65]).isLowResolution()).toBe(
      true,
    );
  });

  it('ne limite pas un dessin de la bibliothèque, vectoriel', () => {
    expect(starImage().isLowResolution()).toBe(false);
  });

  it('n’est jamais signalée : elle peut franchir un pli ou une fenêtre et aller jusqu’aux bords', () => {
    expect(starImage().crossesFold()).toBe(false);
    expect(starImage().crossesWindow()).toBe(false);
    expect(starImage().leavesSafeArea()).toBe(false);
  });

  it('s’assombrit, puis s’éclaircit', () => {
    const image = starImage();

    image.changeDarkened(true);
    expect(image.darkened).toBe(true);
    image.changeDarkened(false);
    expect(image.darkened).toBe(false);
  });
});

describe('Un texte libre', () => {
  // Un texte posé au recto, au milieu de la façade.
  function textBlock(content: string): Text {
    return new Text(
      {
        number: 7,
        surface: 'jcard_front',
        posXMm: 20.75,
        posYMm: 27.5,
        widthMm: 60,
        heightMm: 10,
        rotationDegrees: 0,
        stackRank: 7,
      },
      content,
    );
  }

  it('donne sa nature et son contenu', () => {
    expect(textBlock('Pour Théo').natureValues()).toEqual({
      type: 'text',
      content: 'Pour Théo',
    });
  });

  it('change de contenu', () => {
    const text = textBlock('Pour Théo');

    text.changeContent('Pour Léa');

    expect(text.content).toBe('Pour Léa');
  });

  it('refuse un contenu vide, sans changer', () => {
    const text = textBlock('Pour Théo');

    expect(() => text.changeContent('')).toThrow(RangeError);
    expect(text.content).toBe('Pour Théo');
  });
});
