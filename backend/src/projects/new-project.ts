import {
  type DisplayedData,
  LinkedBlock,
  type Surface,
} from '../elements/element.js';

// Un nouveau projet part du modèle Sombre (SPECS § 2.2) : sa palette, son jeu typographique,
// une J-card de 3 volets à rabat standard et une liste numérotée avec les durées.
// L'étape 2 permet ensuite de repartir d'un autre modèle.
export const NEW_PROJECT_SETTINGS = {
  primaryColor: '#1A1C1B',
  secondaryColor: '#F1F1EE',
  accentColor: '#FFED00',
  typeSet: 'dark',
  insertType: 'jcard',
  flapType: 'standard',
  panelCount: 3,
  numberedTracklist: true,
  showDurations: true,
};

// Ses deux étiquettes, A et B, prennent la couleur de fond de la J-card,
// avec les coins arrondis et les trous des moyeux.
export const NEW_STICKER_SETTINGS = {
  backgroundColor: NEW_PROJECT_SETTINGS.primaryColor,
  roundedCorners: true,
  hubHoles: true,
};

// Les éléments de départ du modèle Sombre, d'après la maquette D04. La J-card se lit dépliée,
// la façade en haut : 101,5 mm de large ; en hauteur, la façade (0 à 65 mm), le dos (65 à 77,5)
// et le rabat (77,5 à 104). Chaque cadre se tient à 3 mm des bords et des plis (SPECS § 2.1).
// La liste de la face B va au verso, à l'intérieur de la J-card.
const NEW_PROJECT_BLOCKS: {
  surface: Surface;
  displayedData: DisplayedData;
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
}[] = [
  // façade : le titre, puis la durée de la face A
  {
    surface: 'jcard_front',
    displayedData: 'title',
    posXMm: 5.9,
    posYMm: 30,
    widthMm: 89.6,
    heightMm: 9,
  },
  {
    surface: 'jcard_front',
    displayedData: 'duration_a',
    posXMm: 5.9,
    posYMm: 55.3,
    widthMm: 89.6,
    heightMm: 3.5,
  },
  // dos : le titre, une seconde fois
  {
    surface: 'jcard_front',
    displayedData: 'title',
    posXMm: 5.9,
    posYMm: 68.75,
    widthMm: 89.6,
    heightMm: 5,
  },
  // rabat : la liste de la face A, et les mentions à côté
  {
    surface: 'jcard_front',
    displayedData: 'tracklist_a',
    posXMm: 5.9,
    posYMm: 80.5,
    widthMm: 55,
    heightMm: 20,
  },
  {
    surface: 'jcard_front',
    displayedData: 'notes',
    posXMm: 62.9,
    posYMm: 80.5,
    widthMm: 32.6,
    heightMm: 3.2,
  },
  {
    surface: 'jcard_back',
    displayedData: 'tracklist_b',
    posXMm: 5.9,
    posYMm: 6,
    widthMm: 89.6,
    heightMm: 30,
  },
];

// Les blocs liés d'un nouveau projet, numérotés de 1 à 6 et empilés dans cet ordre, sans rotation.
export function newProjectElements(): LinkedBlock[] {
  return NEW_PROJECT_BLOCKS.map(
    (block, index) =>
      new LinkedBlock(
        {
          number: index + 1,
          surface: block.surface,
          posXMm: block.posXMm,
          posYMm: block.posYMm,
          widthMm: block.widthMm,
          heightMm: block.heightMm,
          rotationDegrees: 0,
          stackRank: index + 1,
        },
        block.displayedData,
      ),
  );
}
