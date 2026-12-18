import { useTranslations } from 'next-intl';
import {
  jcardWeightOf,
  type Layout,
  type Placement,
  type Sheet,
} from '../../exports';
import { isOnJcard, type PanelCount, type Surface } from '../../project';
import styles from './export.module.scss';

// Une page A4, en millimètres.
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;

// La place d'une pièce compte son fond perdu (3 mm, SPECS § 2.1) et ses repères (5 mm,
// § 2.3) : la vignette dessine la pièce à l'intérieur.
const BLEED_MM = 3;
const MARK_LENGTH_MM = 5;
const PIECE_MARGIN_MM = BLEED_MM + MARK_LENGTH_MM;

// Une face de feuille, telle que le PDF l'imprimera : une page.
type PrintedSide = { sheet: Sheet; placements: Placement[]; isBack: boolean };

function sidesOf(layout: Layout): PrintedSide[] {
  const sides: PrintedSide[] = [];
  for (const sheet of layout.sheets) {
    sides.push({ sheet, placements: sheet.front, isBack: false });
    if (sheet.back.length > 0) {
      sides.push({ sheet, placements: sheet.back, isBack: true });
    }
  }
  return sides;
}

type SheetPreviewsProps = {
  layout: Layout;
  // le grammage conseillé de la J-card dépend de son nombre de volets
  panelCount: PanelCount;
};

// Les pages du PDF en vignettes (maquettes D07, M09, D08) : la place de chaque pièce sur sa
// feuille, et sous chaque page ses pièces et son papier. L'API calcule la mise en page ; l'écran
// la montre.
export default function SheetPreviews({
  layout,
  panelCount,
}: Readonly<SheetPreviewsProps>) {
  const t = useTranslations('Export');

  // Les pièces d'une page, chacune nommée une fois.
  function piecesOf(placements: Placement[]): string {
    const pieces = new Set<Surface>(
      placements.map((placement) => placement.piece),
    );
    return [...pieces].map((piece) => t(`pages.${piece}`)).join(', ');
  }

  // Le papier d'une page : son grammage s'il porte la J-card, sa nature s'il ne porte que des
  // étiquettes.
  function paperOf(side: PrintedSide): string {
    const support = side.sheet.support;
    const name = t(`supports.${support}.name`);
    const holdsJcard = side.placements.some((placement) =>
      isOnJcard({ surface: placement.piece }),
    );
    if (
      support === 'cardstock' ||
      support === 'photo' ||
      (support === 'plain' && holdsJcard)
    ) {
      return t('pages.jcardPaper', {
        support: name,
        weight: jcardWeightOf(support, panelCount),
      });
    }
    return t('pages.stickerPaper', {
      support: name,
      detail: t(`supports.${support}.stickerDetail`),
    });
  }

  const sides = sidesOf(layout);

  return (
    <ol className={styles.pages}>
      {sides.map((side, index) => {
        // une page n'a pas d'autre identifiant que son numéro dans le PDF
        const pageNumber = index + 1;
        return (
          <li key={pageNumber} className={styles.page}>
            <svg
              viewBox={`0 0 ${PAGE_WIDTH_MM} ${PAGE_HEIGHT_MM}`}
              aria-hidden="true"
              className={styles.pageDrawing}
            >
              <rect
                width={PAGE_WIDTH_MM}
                height={PAGE_HEIGHT_MM}
                className={styles.sheetPaper}
              />
              {/* deux pièces d'une page n'ont jamais la même place */}
              {side.placements.map((placement) => (
                <rect
                  key={`${placement.xMm}-${placement.yMm}`}
                  x={placement.xMm + PIECE_MARGIN_MM}
                  y={placement.yMm + PIECE_MARGIN_MM}
                  width={placement.widthMm - 2 * PIECE_MARGIN_MM}
                  height={placement.heightMm - 2 * PIECE_MARGIN_MM}
                  className={styles.sheetPiece}
                />
              ))}
            </svg>
            <p className={styles.pageCaption}>
              {t('pages.page', { number: pageNumber })}
              {/* le dos d'une feuille retournée suit sa face dans le PDF */}
              {side.isBack &&
                ` · ${t('pages.back', { front: pageNumber - 1 })}`}
              {` · ${piecesOf(side.placements)}`}
            </p>
            <p className={styles.pagePaper}>{paperOf(side)}</p>
          </li>
        );
      })}
    </ol>
  );
}
