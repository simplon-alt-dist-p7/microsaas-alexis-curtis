import { useTranslations } from 'next-intl';
import { useId } from 'react';
import buttonStyles from '@/components/Button/Button.module.scss';
import ButtonLink from '@/components/Button/ButtonLink';
import {
  jcardWeightOf,
  pageCountOf,
  type ExportResult,
  type JcardSupport,
  type Layout,
  type StickerSupport,
} from '../../exports';
import type { PanelCount } from '../../project';
import styles from './export.module.scss';
import type { Finish } from './FinishChoice';
import SheetPreviews from './SheetPreviews';

type ExportDoneProps = {
  result: ExportResult;
  layout: Layout;
  panelCount: PanelCount;
  // le papier de chaque pièce exportée, rappelé avant d'imprimer ; null si elle ne l'est pas
  jcardPaper: { support: JcardSupport; finish: Finish } | null;
  stickerPaper: { support: StickerSupport; finish: Finish } | null;
};

// Le PDF prêt (maquette D08) : ses pages, le lien pour le télécharger, et les consignes avant
// d'imprimer.
export default function ExportDone({
  result,
  layout,
  panelCount,
  jcardPaper,
  stickerPaper,
}: Readonly<ExportDoneProps>) {
  const t = useTranslations('Export.done');
  const titleId = useId();
  const instructionsTitleId = useId();
  // des feuilles s'impriment des deux côtés : leur dos passe après un retournement
  const hasBackSides = layout.sheets.some((sheet) => sheet.back.length > 0);

  return (
    <section aria-labelledby={titleId} className={styles.done}>
      <div className={styles.doneHeader}>
        <h2 id={titleId} className={styles.doneTitle}>
          {t('title')}
        </h2>
        <p className={styles.doneFile}>
          {t('file', { fileName: result.fileName, pages: pageCountOf(layout) })}
        </p>
      </div>
      <div className={styles.donePages}>
        <SheetPreviews layout={layout} panelCount={panelCount} />
      </div>
      <div className={styles.instructions}>
        <p id={instructionsTitleId} className={styles.instructionsTitle}>
          {t('beforePrinting')}
        </p>
        <ol
          aria-labelledby={instructionsTitleId}
          className={styles.instructionList}
        >
          <li className={styles.instruction}>
            <span>
              {t('fullScale')}{' '}
              <span className={styles.instructionDetail}>
                {t('fullScaleDetail')}
              </span>
            </span>
          </li>
          {jcardPaper !== null && (
            <li className={styles.instruction}>
              <span>
                {t('jcardPaper', {
                  support: jcardPaper.support,
                  weight: jcardWeightOf(jcardPaper.support, panelCount),
                  finish: jcardPaper.finish,
                })}
              </span>
            </li>
          )}
          {stickerPaper !== null && (
            <li className={styles.instruction}>
              <span>
                {t('stickerPaper', {
                  support: stickerPaper.support,
                  finish: stickerPaper.finish,
                })}
              </span>
            </li>
          )}
          {hasBackSides && (
            <li className={styles.instruction}>
              <span>{t('flip')}</span>
            </li>
          )}
          <li className={styles.instruction}>
            <span>
              {t('cut', { fold: jcardPaper !== null ? 'yes' : 'no' })}
            </span>
          </li>
        </ol>
      </div>
      <div className={styles.doneActions}>
        {/* Le stockage sert le PDF par un lien signé, qui nomme le fichier téléchargé. */}
        <a
          href={result.url}
          className={`${buttonStyles.button} ${buttonStyles.primary}`}
        >
          {t('download')}
        </a>
        <ButtonLink href="/projects" variant="secondary">
          {t('backToProjects')}
        </ButtonLink>
      </div>
      <p className={styles.doneHint}>{t('linkLifetime')}</p>
    </section>
  );
}
