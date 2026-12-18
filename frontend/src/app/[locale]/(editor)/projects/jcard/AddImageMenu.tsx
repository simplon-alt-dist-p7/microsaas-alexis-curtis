import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState, type ChangeEvent } from 'react';
import { ApiError } from '@/lib/api';
import {
  LIBRARY_KINDS,
  libraryVisual,
  useLibrary,
  type LibraryItem,
} from '../../library';
import {
  addElement,
  type NewElement,
  type Project,
  type Surface,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import {
  depositVisual,
  useMyVisuals,
  VISUAL_MAX_BYTES,
  VISUAL_TYPES,
  type Visual,
} from '../../visuals';
import styles from './jcard.module.scss';
import { newestNumber, newImageFrame } from './new-element-frame';
import { paletteOfSurface } from './palettes';
import { useFailureMessage } from './useFailureMessage';

// Un visuel se pose à la taille qu'il a à 300 dpi, un pouce faisant 25,4 mm.
const PRINT_DPI = 300;
const MM_PER_INCH = 25.4;

// Les refus de l'API pour un dépôt : trop lourd, ou ni JPG ni PNG.
const PAYLOAD_TOO_LARGE = 413;
const UNSUPPORTED_MEDIA_TYPE = 415;

type AddImageMenuProps = {
  project: Project;
  // la face composée, où se pose l'image
  surface: Surface;
  // l'image posée, pour qu'elle soit sélectionnée aussitôt
  onAdded: (elementNumber: number) => void;
};

// « + Image » (maquettes D04 et D04a) ouvre mes visuels, à déposer ou à reprendre d'un projet à
// l'autre, puis la bibliothèque commune : ses formes, ses motifs et ses badges, chacun montré dans
// les couleurs du projet. Une image se pose au milieu de la façade ou de l'étiquette, réduite
// s'il le faut pour y tenir.
export default function AddImageMenu({
  project,
  surface,
  onAdded,
}: Readonly<AddImageMenuProps>) {
  const t = useTranslations('Jcard');
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  // le refus d'un fichier avant tout envoi, dans la langue de la page
  const [fileProblem, setFileProblem] = useState('');
  // la bibliothèque et mes visuels ne se lisent qu'à la première ouverture
  const library = useLibrary(isOpen);
  // les dessins se montrent dans les couleurs de la face où ils se poseront
  const colors = paletteOfSurface(project, surface);
  const visuals = useMyVisuals(isOpen);
  const add = useProjectWrite(project.id, (current, element: NewElement) =>
    addElement(project.id, current.version, element),
  );
  const deposit = useMutation({
    mutationFn: depositVisual,
    onSuccess: async (visual) => {
      // le nouveau visuel rejoint « Mes visuels », puis se pose sur la face composée
      await queryClient.invalidateQueries({ queryKey: ['visuals'] });
      placeVisual(visual);
    },
  });
  const failureMessage = useFailureMessage(add.error);

  function place(element: NewElement): void {
    add.mutate(element, {
      onSuccess: (result) => {
        setIsOpen(false);
        onAdded(newestNumber(result.project));
      },
    });
  }

  function placeLibraryItem(item: LibraryItem): void {
    place({
      surface,
      ...newImageFrame(project, surface, item.widthMm, item.heightMm),
      type: 'image',
      visualFile: libraryVisual(item.name),
    });
  }

  function placeVisual(visual: Visual): void {
    place({
      surface,
      ...newImageFrame(
        project,
        surface,
        (visual.widthPx / PRINT_DPI) * MM_PER_INCH,
        (visual.heightPx / PRINT_DPI) * MM_PER_INCH,
      ),
      type: 'image',
      visualFile: visual.visualFile,
    });
  }

  // Un fichier choisi : refusé tout de suite s'il est trop lourd ou d'un autre format, envoyé sinon.
  function handleFile(event: ChangeEvent<HTMLInputElement>): void {
    const [file] = event.currentTarget.files ?? [];
    // le même fichier pourra être choisi de nouveau
    event.currentTarget.value = '';
    if (file === undefined) {
      return;
    }
    if (!VISUAL_TYPES.includes(file.type)) {
      setFileProblem(t('add.errors.notJpegOrPng'));
      return;
    }
    if (file.size > VISUAL_MAX_BYTES) {
      setFileProblem(t('add.errors.tooHeavy'));
      return;
    }
    setFileProblem('');
    deposit.mutate(file);
  }

  // Le refus d'un dépôt par l'API, dans la langue de la page.
  function depositMessage(): string {
    if (!(deposit.error instanceof ApiError)) {
      return deposit.isError ? t('add.errors.depositFailed') : '';
    }
    if (deposit.error.status === PAYLOAD_TOO_LARGE) {
      return t('add.errors.tooHeavy');
    }
    if (deposit.error.status === UNSUPPORTED_MEDIA_TYPE) {
      return t('add.errors.notJpegOrPng');
    }
    return t('add.errors.depositFailed');
  }

  return (
    <div className={styles.addMenu}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={styles.addButton}
      >
        {t('add.image')}
      </button>
      {isOpen && (
        <div className={styles.library}>
          <section
            aria-label={t('add.myVisuals')}
            className={styles.libraryGroup}
          >
            <p className={styles.libraryTitle}>{t('add.myVisuals')}</p>
            <p className={styles.libraryKind}>{t('add.myVisualsDetail')}</p>
            {/* Le vrai champ de fichier, caché sous son libellé : le clavier l'atteint et
                l'ouvre avec Entrée ou Espace. */}
            <label className={styles.depositButton}>
              <input
                type="file"
                accept={VISUAL_TYPES.join(',')}
                disabled={deposit.isPending}
                onChange={handleFile}
                className={styles.radio}
              />
              {deposit.isPending ? t('add.depositing') : t('add.deposit')}
            </label>
            <p role="alert" className={styles.settingsAlert}>
              {fileProblem === '' ? depositMessage() : fileProblem}
            </p>
            {visuals.isPending && (
              <p role="status">{t('add.visualsLoading')}</p>
            )}
            {visuals.isError && <p role="alert">{t('add.visualsFailed')}</p>}
            {visuals.data !== undefined && visuals.data.length > 0 && (
              <ul className={styles.libraryItems}>
                {visuals.data.map((visual, index) => (
                  <li key={visual.visualFile}>
                    <button
                      type="button"
                      disabled={add.isPending}
                      onClick={() => placeVisual(visual)}
                      className={styles.libraryItem}
                    >
                      {/* L'image elle-même ; le texte du bouton la nomme. Servie telle quelle
                          (unoptimized) : déjà normalisée en WebP par l'API, elle n'a rien à
                          gagner à l'optimiseur de Next.js. */}
                      <Image
                        src={visual.url}
                        alt=""
                        width={visual.widthPx}
                        height={visual.heightPx}
                        unoptimized
                        className={styles.libraryPreview}
                      />
                      {t('add.visualNumber', { number: index + 1 })}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section
            aria-label={t('add.library')}
            className={styles.libraryGroup}
          >
            <p className={styles.libraryTitle}>{t('add.library')}</p>
            {library.isPending && (
              <p role="status">{t('add.libraryLoading')}</p>
            )}
            {library.isError && <p role="alert">{t('add.libraryFailed')}</p>}
            {library.data !== undefined &&
              LIBRARY_KINDS.map((kind) => (
                <div key={kind} className={styles.libraryGroup}>
                  <p className={styles.libraryKind}>
                    {t(`library.kinds.${kind}`)}
                  </p>
                  <ul className={styles.libraryItems}>
                    {library.data
                      .filter((item) => item.kind === kind)
                      .map((item) => (
                        <li key={item.name}>
                          <button
                            type="button"
                            disabled={add.isPending}
                            onClick={() => placeLibraryItem(item)}
                            className={styles.libraryItem}
                          >
                            {/* le dessin, dans les couleurs de la face : sur son fond, de sa couleur */}
                            <svg
                              viewBox={`0 0 ${item.widthMm} ${item.heightMm}`}
                              aria-hidden="true"
                              className={styles.libraryPreview}
                              style={{
                                backgroundColor: colors.primary,
                              }}
                            >
                              <path
                                d={item.path}
                                fillRule="evenodd"
                                fill={colors[item.color]}
                              />
                            </svg>
                            {t(`library.names.${item.name}`)}
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
          </section>
        </div>
      )}
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </div>
  );
}
