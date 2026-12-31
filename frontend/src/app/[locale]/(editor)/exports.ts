import { keepPreviousData, useQuery } from '@tanstack/react-query';
import * as z from 'zod';
import { ApiError } from '@/lib/api';
import { SURFACES, type PanelCount, type Surface } from './project';

// Les supports de chaque pièce (SPECS § 2.5) : le papier ordinaire des deux pièces est le même.
export const JCARD_SUPPORTS = ['plain', 'cardstock', 'photo'] as const;
export const STICKER_SUPPORTS = ['plain', 'vinyl', 'adhesive_photo'] as const;

export type JcardSupport = (typeof JCARD_SUPPORTS)[number];
export type StickerSupport = (typeof STICKER_SUPPORTS)[number];

// Le grammage conseillé de chaque support de la J-card, en g/m² (SPECS § 2.5).
const JCARD_WEIGHTS: Record<
  JcardSupport,
  { minimumGsm: number; maximumGsm: number }
> = {
  plain: { minimumGsm: 80, maximumGsm: 120 },
  cardstock: { minimumGsm: 200, maximumGsm: 250 },
  photo: { minimumGsm: 180, maximumGsm: 230 },
};

// À 5 volets, la J-card ne dépasse pas 200 g/m² : le boîtier n'offre que 14 mm intérieurs, et
// chaque pli ajoute de l'épaisseur (SPECS § 2.5).
const FIVE_PANELS_MAXIMUM_GSM = 200;

// Le grammage conseillé d'un support de la J-card pour ce nombre de volets : « 200-250 », ou
// « 200 » quand il n'en reste qu'un.
export function jcardWeightOf(
  support: JcardSupport,
  panelCount: PanelCount,
): string {
  const weight = JCARD_WEIGHTS[support];
  let maximumGsm = weight.maximumGsm;
  if (panelCount === 5) {
    maximumGsm = Math.min(maximumGsm, FIVE_PANELS_MAXIMUM_GSM);
  }
  if (maximumGsm === weight.minimumGsm) {
    return String(maximumGsm);
  }
  return `${weight.minimumGsm}-${maximumGsm}`;
}

// Le verso de la J-card : au dos de la même feuille, en la retournant, ou sur une autre feuille,
// les deux couches collées dos à dos (SPECS § 2.4).
export const VERSO_METHODS = ['flip', 'layers'] as const;

export type VersoMethod = (typeof VERSO_METHODS)[number];

// Le nombre d'exemplaires d'une pièce, de 1 à 12, comme l'API l'accepte.
export const MAX_COPIES = 12;

// Les choix de la mise en page, que l'API met en page sans rien enregistrer.
export type LayoutOptions = {
  pieces: { piece: Surface; copies: number }[];
  jcardSupport: JcardSupport;
  stickerSupport: StickerSupport;
  shareSheets: boolean;
  verso: VersoMethod;
};

// Tous les choix d'un export : la mise en page, les repères, et la langue des mentions que
// Curtis imprime sur les pièces.
export type ExportOptions = LayoutOptions & {
  cutMarks: boolean;
  foldMarks: boolean;
  controlMark: boolean;
  language: 'fr' | 'en';
};

// Une pièce posée sur une face de feuille, en millimètres : la place qu'elle occupe, repères
// compris, et son sens.
const placementSchema = z.object({
  piece: z.enum(SURFACES),
  xMm: z.number(),
  yMm: z.number(),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  rotationDegrees: z.union([z.literal(0), z.literal(90), z.literal(270)]),
});

// La mise en page telle que l'API la rend, vérifiée avant usage : la réponse vient d'un autre
// service.
const layoutSchema = z.object({
  sheets: z.array(
    z.object({
      support: z.enum([...JCARD_SUPPORTS, ...STICKER_SUPPORTS]),
      front: z.array(placementSchema),
      back: z.array(placementSchema),
    }),
  ),
  passCount: z.number().int().nonnegative(),
  misalignmentRisk: z.boolean(),
});

export type Layout = z.infer<typeof layoutSchema>;

export type Sheet = Layout['sheets'][number];

export type Placement = Sheet['front'][number];

// Un export enregistré : son numéro, le lien de son PDF, valable cinq minutes, et le nom du
// fichier téléchargé.
const exportSchema = z.object({
  number: z.number().int().positive(),
  url: z.url(),
  fileName: z.string(),
});

export type ExportResult = z.infer<typeof exportSchema>;

// Envoie des choix à l'API et rend sa réponse, que l'appelant vérifie avant de s'en servir.
async function postJson(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<unknown> {
  const response = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return response.json();
}

// La mise en page de ces choix ; l'étape la redemande à chaque choix, et garde la précédente
// affichée le temps de la réponse. Sans pièce choisie, ou quand l'écran n'en a pas besoin, il n'y
// a rien à demander.
export function useLayout(
  projectId: number,
  options: LayoutOptions,
  enabled = true,
) {
  return useQuery({
    queryKey: ['layout', projectId, options],
    queryFn: async () =>
      layoutSchema.parse(
        await postJson(`/projects/${projectId}/exports/layout`, options),
      ),
    enabled: enabled && options.pieces.length > 0,
    placeholderData: keepPreviousData,
  });
}

// Exporte le projet tel que l'aperçu l'a montré : avec la version lue (If-Match).
export async function exportPdf(
  projectId: number,
  version: string,
  options: ExportOptions,
): Promise<ExportResult> {
  return exportSchema.parse(
    await postJson(`/projects/${projectId}/exports`, options, {
      'If-Match': version,
    }),
  );
}

// Les pages du PDF : une par face imprimée, le dos d'une feuille retournée compris.
export function pageCountOf(layout: Layout): number {
  let pageCount = 0;
  for (const sheet of layout.sheets) {
    pageCount += sheet.back.length > 0 ? 2 : 1;
  }
  return pageCount;
}
