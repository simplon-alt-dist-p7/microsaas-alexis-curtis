import type { TypeSet } from '../projects/type-set.js';

// Un style de texte d'un jeu typographique, tel que le PDF l'imprime : sa police, puis les mesures
// de l'aperçu (frontend/…/jcard-layout.ts), en fractions de la taille, pour un texte placé de la
// même façon à l'écran et sur le papier.
export type TextStyle = {
  // le fichier de la police dans backend/fonts, et l'instance nommée d'une police variable
  fontFile: string;
  fontInstance: string | null;
  letterSpacingEm: number;
  // la hauteur d'une ligne
  lineHeightRatio: number;
  // le haut et le bas des lettres, lus dans le fichier de la police (table hhea)
  ascenderEm: number;
  descenderEm: number;
  // le style écrit tout en capitales
  uppercase: boolean;
};

// Les trois jeux typographiques : une police pour le titre, une autre pour le reste. Les fichiers
// sont ceux que sert Google Fonts à l'aperçu (dépôt google/fonts), sous licence libre (OFL).
// Chaque style a son propre fichier : PDFKit range ses polices par nom PostScript, que les
// instances d'une police variable partagent, et deux graisses d'un même fichier se confondraient.
export const TYPE_SET_STYLES: Record<
  TypeSet,
  { title: TextStyle; text: TextStyle }
> = {
  // Sombre : Inter ExtraBold et JetBrains Mono, tout en capitales.
  dark: {
    title: {
      fontFile: 'inter/Inter[opsz,wght].ttf',
      fontInstance: 'ExtraBold',
      letterSpacingEm: -0.04,
      lineHeightRatio: 1,
      ascenderEm: 1984 / 2048,
      descenderEm: -494 / 2048,
      uppercase: true,
    },
    text: {
      fontFile: 'jetbrainsmono/JetBrainsMono[wght].ttf',
      fontInstance: 'Regular',
      letterSpacingEm: 0.1,
      lineHeightRatio: 1.7,
      ascenderEm: 1.02,
      descenderEm: -0.3,
      uppercase: true,
    },
  },
  // Blanc : Instrument Sans SemiBold et IBM Plex Mono, en casse normale.
  white: {
    title: {
      fontFile: 'instrumentsans/InstrumentSans[wdth,wght].ttf',
      fontInstance: 'SemiBold',
      letterSpacingEm: -0.03,
      lineHeightRatio: 1,
      ascenderEm: 0.97,
      descenderEm: -0.25,
      uppercase: false,
    },
    text: {
      fontFile: 'ibmplexmono/IBMPlexMono-Regular.ttf',
      fontInstance: null,
      letterSpacingEm: 0,
      lineHeightRatio: 1.6,
      ascenderEm: 1.025,
      descenderEm: -0.275,
      uppercase: false,
    },
  },
  // Vermillon : Anton, en capitales, et Courier Prime, en casse normale.
  vermilion: {
    title: {
      fontFile: 'anton/Anton-Regular.ttf',
      fontInstance: null,
      letterSpacingEm: 0.01,
      lineHeightRatio: 1,
      ascenderEm: 2409 / 2048,
      descenderEm: -674 / 2048,
      uppercase: true,
    },
    text: {
      fontFile: 'courierprime/CourierPrime-Regular.ttf',
      fontInstance: null,
      letterSpacingEm: 0,
      lineHeightRatio: 1.5,
      ascenderEm: 1600 / 2048,
      descenderEm: -700 / 2048,
      uppercase: false,
    },
  },
};
