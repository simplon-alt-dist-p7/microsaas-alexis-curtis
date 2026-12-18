// Un visuel déposé se désigne ainsi : « visuals/7/2f1c9a3e-…-2788x1270.webp ». Son nom porte son
// propriétaire et sa définition en pixels : la règle des 300 dpi la lit sans ouvrir le fichier, et
// la base ne garde pas ces caractéristiques, qui appartiennent au stockage (dictionnaire des
// données, « visuel »).
const VISUALS_PREFIX = 'visuals/';
const VISUAL_FILE =
  /^visuals\/(\d+)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-(\d+)x(\d+)\.webp$/;

export type VisualDetails = {
  ownerId: number;
  widthPx: number;
  heightPx: number;
};

export function visualFileOf(
  ownerId: number,
  id: string,
  widthPx: number,
  heightPx: number,
): string {
  return `${VISUALS_PREFIX}${ownerId}/${id}-${widthPx}x${heightPx}.webp`;
}

// Le propriétaire et la définition d'un visuel déposé ; null pour un dessin de la bibliothèque
// ou une référence mal formée.
export function visualDetailsOf(visualFile: string): VisualDetails | null {
  const match = VISUAL_FILE.exec(visualFile);
  if (match === null) {
    return null;
  }
  return {
    ownerId: Number(match[1]),
    widthPx: Number(match[2]),
    heightPx: Number(match[3]),
  };
}

// Le chemin du fichier dans le bucket des visuels : la référence, sans « visuals/ ».
export function storagePathOf(visualFile: string): string {
  return visualFile.slice(VISUALS_PREFIX.length);
}

// Le dossier des visuels d'un utilisateur, dans le bucket.
export function storageFolderOf(ownerId: number): string {
  return String(ownerId);
}

// Un visuel que cet utilisateur a déposé : lui seul peut le poser sur ses J-cards.
export function isOwnVisual(userId: number, visualFile: string): boolean {
  return visualDetailsOf(visualFile)?.ownerId === userId;
}
