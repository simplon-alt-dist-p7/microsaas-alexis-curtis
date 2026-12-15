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
