'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import Button from '@/components/Button/Button';
import ChoiceCards from '@/components/ChoiceCards/ChoiceCards';
import OptionRow from '@/components/OptionRow/OptionRow';
import { ApiError, PRECONDITION_FAILED, TOO_MANY_REQUESTS } from '@/lib/api';
import EditorStep from '../../EditorStep';
import {
  exportPdf,
  JCARD_SUPPORTS,
  jcardWeightOf,
  MAX_COPIES,
  pageCountOf,
  STICKER_SUPPORTS,
  useLayout,
  type JcardSupport,
  type Layout,
  type LayoutOptions,
  type StickerSupport,
  type VersoMethod,
} from '../../exports';
import {
  projectQueryKey,
  type Project,
  type Surface,
  type VersionedProject,
} from '../../project';
import styles from './export.module.scss';
import ExportDone from './ExportDone';
import FinishChoice, { type Finish } from './FinishChoice';
import ProjectSummary from './ProjectSummary';
import RadioCards from './RadioCards';
import SheetPreviews from './SheetPreviews';

// Les quatre pièces exportables (SPECS § 2.3), dans l'ordre de la maquette D07.
const PIECES: Surface[] = ['jcard_front', 'jcard_back', 'label_a', 'label_b'];

// Le nombre d'exemplaires proposé pour chaque pièce : de 1 à 12.
const COPY_COUNTS = Array.from({ length: MAX_COPIES }, (_, index) => index + 1);

type PieceChoice = { chosen: boolean; copies: number };

// L'étape 5 de l'éditeur : l'export en PDF (maquettes D07, M09), puis le PDF prêt (D08).
export default function Export() {
  return (
    <EditorStep step="export">
      {(project) => <ProjectExport project={project} />}
    </EditorStep>
  );
}

function ProjectExport({ project }: Readonly<{ project: Project }>) {
  const t = useTranslations('Export');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const summaryTitleId = useId();
  const previewTitleId = useId();
  const paperTitleId = useId();
  const [pieces, setPieces] = useState<Record<Surface, PieceChoice>>({
    jcard_front: { chosen: true, copies: 1 },
    jcard_back: { chosen: true, copies: 1 },
    label_a: { chosen: true, copies: 1 },
    label_b: { chosen: true, copies: 1 },
  });
  // le support proposé à chaque pièce (SPECS § 2.5) : cartonné pour la J-card, vinyle adhésif
  // pour les étiquettes
  const [jcardSupport, setJcardSupport] = useState<JcardSupport>('cardstock');
  const [stickerSupport, setStickerSupport] = useState<StickerSupport>('vinyl');
  const [jcardFinish, setJcardFinish] = useState<Finish>('matte');
  const [stickerFinish, setStickerFinish] = useState<Finish>('matte');
  const [marks, setMarks] = useState({
    cutMarks: true,
    foldMarks: true,
    controlMark: true,
  });
  const [shareSheets, setShareSheets] = useState(true);
  const [verso, setVerso] = useState<VersoMethod>('flip');

  const hasJcard = pieces.jcard_front.chosen || pieces.jcard_back.chosen;
  const hasStickers = pieces.label_a.chosen || pieces.label_b.chosen;
  // seul le papier ordinaire, commun aux deux pièces, se partage entre la J-card et les étiquettes
  const canShare = hasJcard && hasStickers && jcardSupport === stickerSupport;
  // la manière d'obtenir le verso ne compte que si la J-card s'exporte des deux côtés
  const hasBothSides = pieces.jcard_front.chosen && pieces.jcard_back.chosen;
  const options: LayoutOptions = {
    pieces: PIECES.filter((piece) => pieces[piece].chosen).map((piece) => ({
      piece,
      copies: pieces[piece].copies,
    })),
    jcardSupport,
    stickerSupport,
    shareSheets: canShare && shareSheets,
    verso,
  };
  const hasPieces = options.pieces.length > 0;
  const layout = useLayout(project.id, options);
  // l'autre choix de chaque option, pour en annoncer les feuilles et les passages (SPECS § 2.4)
  const otherSharing = useLayout(
    project.id,
    { ...options, shareSheets: !options.shareSheets },
    canShare,
  );
  const otherVerso = useLayout(
    project.id,
    { ...options, verso: verso === 'flip' ? 'layers' : 'flip' },
    hasBothSides,
  );

  const generate = useMutation({
    mutationFn: () => {
      const current = queryClient.getQueryData<VersionedProject>(
        projectQueryKey(project.id),
      );
      if (current === undefined) {
        throw new Error('Le projet n’est pas encore lu');
      }
      return exportPdf(project.id, current.version, {
        ...options,
        ...marks,
        language: locale === 'en' ? 'en' : 'fr',
      });
    },
    onSuccess: async () => {
      // le projet est désormais prêt dans « Mes projets »
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: async (error) => {
      // un autre appareil a changé le projet : l'écran le relit
      if (error instanceof ApiError && error.status === PRECONDITION_FAILED) {
        await queryClient.invalidateQueries({
          queryKey: projectQueryKey(project.id),
        });
      }
    },
  });

  // Les feuilles et les passages d'une mise en page ; rien tant que l'API ne l'a pas calculée.
  function countsOf(each: Layout | undefined): string | undefined {
    if (each === undefined) {
      return undefined;
    }
    return t('counts', { sheets: each.sheets.length, passes: each.passCount });
  }

  // Pour le verso, le risque de décalage en plus.
  function versoCountsOf(each: Layout | undefined): string | undefined {
    if (each === undefined) {
      return undefined;
    }
    return t('verso.counts', {
      sheets: each.sheets.length,
      passes: each.passCount,
      risk: each.misalignmentRisk ? 'yes' : 'no',
    });
  }

  function changePiece(piece: Surface, changes: Partial<PieceChoice>): void {
    setPieces({ ...pieces, [piece]: { ...pieces[piece], ...changes } });
  }

  let failureMessage = '';
  if (generate.error instanceof ApiError) {
    if (generate.error.status === PRECONDITION_FAILED) {
      failureMessage = t('failures.outdated');
    } else if (generate.error.status === TOO_MANY_REQUESTS) {
      failureMessage = t('failures.tooMany');
    } else {
      failureMessage = t('failures.other');
    }
  } else if (generate.isError) {
    failureMessage = t('failures.other');
  }

  if (generate.isSuccess && layout.data !== undefined) {
    return (
      <ExportDone
        result={generate.data}
        layout={layout.data}
        panelCount={project.panelCount}
        jcardPaper={
          hasJcard ? { support: jcardSupport, finish: jcardFinish } : null
        }
        stickerPaper={
          hasStickers
            ? { support: stickerSupport, finish: stickerFinish }
            : null
        }
      />
    );
  }

  const supportCount = new Set(
    layout.data?.sheets.map((sheet) => sheet.support),
  ).size;

  return (
    <div className={styles.layout}>
      <section
        aria-labelledby={summaryTitleId}
        className={styles.summaryColumn}
      >
        <h2 id={summaryTitleId} className={styles.columnTitle}>
          {t('summary.title')}
        </h2>
        <ProjectSummary project={project} />
        <fieldset className={styles.group}>
          <legend className={styles.label}>{t('pieces.legend')}</legend>
          {PIECES.map((piece) => (
            <div key={piece} className={styles.pieceRow}>
              <OptionRow
                label={t(`pieces.${piece}`)}
                checked={pieces[piece].chosen}
                onChange={(chosen) => changePiece(piece, { chosen })}
              />
              {pieces[piece].chosen && (
                <label className={styles.copies}>
                  <span className={styles.visuallyHidden}>
                    {t('pieces.copiesOf', { piece: t(`pieces.${piece}`) })}
                  </span>
                  <span aria-hidden="true">×</span>
                  <select
                    value={pieces[piece].copies}
                    onChange={(event) =>
                      changePiece(piece, {
                        copies: Number(event.currentTarget.value),
                      })
                    }
                    className={styles.copiesSelect}
                  >
                    {COPY_COUNTS.map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          ))}
        </fieldset>
        <fieldset className={styles.group}>
          <legend className={styles.label}>{t('marks.legend')}</legend>
          <OptionRow
            label={t('marks.cutMarks')}
            checked={marks.cutMarks}
            onChange={(cutMarks) => setMarks({ ...marks, cutMarks })}
          />
          <OptionRow
            label={t('marks.foldMarks')}
            checked={marks.foldMarks}
            onChange={(foldMarks) => setMarks({ ...marks, foldMarks })}
          />
          <OptionRow
            label={t('marks.controlMark')}
            checked={marks.controlMark}
            onChange={(controlMark) => setMarks({ ...marks, controlMark })}
          />
        </fieldset>
      </section>
      <section aria-labelledby={previewTitleId} className={styles.previewArea}>
        <h2 id={previewTitleId} className={styles.visuallyHidden}>
          {t('preview.title')}
        </h2>
        {!hasPieces && <p className={styles.status}>{t('preview.noPiece')}</p>}
        {hasPieces && layout.isLoading && (
          <p className={styles.status}>{t('preview.loading')}</p>
        )}
        {hasPieces && layout.data !== undefined && (
          <SheetPreviews layout={layout.data} panelCount={project.panelCount} />
        )}
        {hasPieces && layout.isError && (
          <div className={styles.failure}>
            <p role="alert" className={styles.alert}>
              {t('preview.failed')}
            </p>
            <Button variant="secondary" onClick={() => void layout.refetch()}>
              {t('preview.retry')}
            </Button>
          </div>
        )}
        {hasBothSides && (
          <div className={`${styles.divided} ${styles.versoChoice}`}>
            <fieldset className={styles.group}>
              <legend className={styles.label}>{t('verso.legend')}</legend>
              <RadioCards
                name="verso"
                cards={(['flip', 'layers'] as const).map((method) => ({
                  value: method,
                  name: t(`verso.${method}`),
                  detail: versoCountsOf(
                    method === verso ? layout.data : otherVerso.data,
                  ),
                }))}
                checkedValue={verso}
                onChange={setVerso}
              />
            </fieldset>
          </div>
        )}
      </section>
      <section aria-labelledby={paperTitleId} className={styles.paperColumn}>
        <h2 id={paperTitleId} className={styles.columnTitle}>
          {t('paper.title')}
        </h2>
        {hasJcard && (
          <fieldset className={styles.group}>
            <legend className={styles.label}>
              {t('paper.jcard', { panelCount: project.panelCount })}
            </legend>
            <ChoiceCards
              name="jcardSupport"
              choices={JCARD_SUPPORTS.map((support) => ({
                value: support,
                name: t(`supports.${support}.name`),
                detail: jcardWeightOf(support, project.panelCount),
              }))}
              checkedValue={jcardSupport}
              onChange={setJcardSupport}
              variant="settings"
            />
            <FinishChoice
              name="jcardFinish"
              legend={t('finishes.jcardLegend')}
              finish={jcardFinish}
              onChange={setJcardFinish}
            />
          </fieldset>
        )}
        {hasStickers && (
          <fieldset className={styles.group}>
            <legend className={styles.label}>{t('paper.stickers')}</legend>
            <ChoiceCards
              name="stickerSupport"
              choices={STICKER_SUPPORTS.map((support) => ({
                value: support,
                name: t(`supports.${support}.name`),
                detail: t(`supports.${support}.stickerDetail`),
              }))}
              checkedValue={stickerSupport}
              onChange={setStickerSupport}
              variant="settings"
            />
            <FinishChoice
              name="stickerFinish"
              legend={t('finishes.stickersLegend')}
              finish={stickerFinish}
              onChange={setStickerFinish}
            />
          </fieldset>
        )}
        {hasJcard && hasStickers && (
          <div className={styles.divided}>
            <fieldset className={styles.group}>
              <legend className={styles.label}>{t('sharing.legend')}</legend>
              <RadioCards
                name="shareSheets"
                cards={[
                  {
                    value: 'share',
                    name: t('sharing.share'),
                    detail: canShare
                      ? countsOf(
                          options.shareSheets ? layout.data : otherSharing.data,
                        )
                      : t('sharing.unavailable'),
                    disabled: !canShare,
                  },
                  {
                    value: 'split',
                    name: t('sharing.split'),
                    detail: countsOf(
                      options.shareSheets ? otherSharing.data : layout.data,
                    ),
                  },
                ]}
                checkedValue={options.shareSheets ? 'share' : 'split'}
                onChange={(value) => setShareSheets(value === 'share')}
              />
            </fieldset>
          </div>
        )}
        <div className={styles.divided}>
          <p className={styles.label}>{t('outcome.title')}</p>
          {hasPieces && layout.data !== undefined && (
            <p className={styles.outcome}>
              {t('outcome.text', {
                pages: pageCountOf(layout.data),
                supports: supportCount,
              })}
            </p>
          )}
        </div>
        {/* L'export reprend les choix que l'aperçu montre : il attend que l'API les ait mis
            en page. */}
        <Button
          variant="primary"
          disabled={
            !hasPieces ||
            layout.data === undefined ||
            layout.isPlaceholderData ||
            generate.isPending
          }
          onClick={() => generate.mutate()}
        >
          {generate.isPending ? t('generating') : t('generate')}
        </Button>
        {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
        <p role="alert" className={styles.alert}>
          {failureMessage}
        </p>
      </section>
    </div>
  );
}
