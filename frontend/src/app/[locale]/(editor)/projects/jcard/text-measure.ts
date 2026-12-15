import { useSyncExternalStore } from 'react';
import type { MeasureText, TextStyle } from './jcard-layout';

// La police d'un style, telle que l'interface la déclare : next/font la range dans une variable
// CSS posée sur <html> (par exemple « 'Inter', 'Inter Fallback' »). L'aperçu dessine et mesure
// avec la même.
export function fontFamilyOf(style: TextStyle): string {
  return getComputedStyle(document.documentElement).getPropertyValue(
    style.fontVariable,
  );
}

// Un seul canvas sert à toutes les mesures.
let measuringContext: CanvasRenderingContext2D | null = null;

// La largeur d'un texte selon la police du navigateur, mesurée à 100 px puis ramenée à une
// taille de 1 : une grande taille garde la précision des petites.
export const measureText: MeasureText = (text, style) => {
  measuringContext ??= document.createElement('canvas').getContext('2d');
  if (measuringContext === null) {
    throw new Error('Ce navigateur ne sait pas mesurer un texte.');
  }
  measuringContext.font = `${style.fontWeight} 100px ${fontFamilyOf(style)}`;
  return measuringContext.measureText(text).width / 100;
};

// Le chargement des polices est un système extérieur à React : useSyncExternalStore lit son
// état et refait le rendu quand un chargement se termine. Une mesure n'est juste qu'avec les
// polices chargées.
function subscribeToFonts(onChange: () => void): () => void {
  document.fonts.addEventListener('loadingdone', onChange);
  document.fonts.addEventListener('loadingerror', onChange);
  return () => {
    document.fonts.removeEventListener('loadingdone', onChange);
    document.fonts.removeEventListener('loadingerror', onChange);
  };
}

function fontsStatus(): FontFaceSetLoadStatus {
  return document.fonts.status;
}

// Au build, la page est générée sans navigateur : rien n'est encore chargé.
function fontsStatusWithoutBrowser(): FontFaceSetLoadStatus {
  return 'loading';
}

export function useFontsStatus(): FontFaceSetLoadStatus {
  return useSyncExternalStore(
    subscribeToFonts,
    fontsStatus,
    fontsStatusWithoutBrowser,
  );
}
