import type { PrintedTexts } from '../elements/printed-lines.js';
import type { InterfaceLanguage } from '../users/interface-language.js';

// Le nombre de titres d'une face, en français : « Aucun titre », « 1 titre », « 5 titres ».
function trackCountInFrench(trackCount: number): string {
  if (trackCount === 0) {
    return 'Aucun titre';
  }
  return trackCount === 1 ? '1 titre' : `${trackCount} titres`;
}

// En anglais : « No tracks », « 1 track », « 5 tracks ».
function trackCountInEnglish(trackCount: number): string {
  if (trackCount === 0) {
    return 'No tracks';
  }
  return trackCount === 1 ? '1 track' : `${trackCount} tracks`;
}

// Les textes que le PDF imprime, dans chaque langue de l'interface : ceux de l'aperçu
// (frontend/messages, Jcard.printed), pour que le PDF imprime comme il montre.
export const PRINTED_TEXTS: Record<InterfaceLanguage, PrintedTexts> = {
  fr: {
    sideHeading: (side) => `Face ${side}`,
    sideDuration: (trackCount, duration) =>
      `${trackCountInFrench(trackCount)} · ${duration}`,
  },
  en: {
    sideHeading: (side) => `Side ${side}`,
    sideDuration: (trackCount, duration) =>
      `${trackCountInEnglish(trackCount)} · ${duration}`,
  },
};
