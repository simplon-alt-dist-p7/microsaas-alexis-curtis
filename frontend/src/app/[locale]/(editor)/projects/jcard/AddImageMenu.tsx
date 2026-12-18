import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  LIBRARY_KINDS,
  libraryVisual,
  useLibrary,
  type LibraryItem,
} from '../../library';
import { addElement, type NewElement, type Project } from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import type { JcardSurface } from './SurfaceToggle';
import {
  frameOnFront,
  newestNumber,
  sizeWithinFront,
} from './new-element-frame';
import { useFailureMessage } from './useFailureMessage';

type AddImageMenuProps = {
  project: Project;
  surface: JcardSurface;
  // l'image posée, pour qu'elle soit sélectionnée aussitôt
  onAdded: (elementNumber: number) => void;
};

// « + Image » (maquettes D04 et D04a) ouvre la bibliothèque commune : ses formes, ses motifs et
// ses badges, chacun montré dans les couleurs du projet. Un dessin se pose au milieu de la
// façade, à sa taille, réduite s'il le faut pour tenir dans la façade.
export default function AddImageMenu({
  project,
  surface,
  onAdded,
}: Readonly<AddImageMenuProps>) {
  const t = useTranslations('Jcard');
  const [isOpen, setIsOpen] = useState(false);
  // la bibliothèque ne se lit qu'à la première ouverture
  const library = useLibrary(isOpen);
  const add = useProjectWrite(project.id, (current, element: NewElement) =>
    addElement(project.id, current.version, element),
  );
  const failureMessage = useFailureMessage(add.error);

  function place(item: LibraryItem): void {
    const size = sizeWithinFront(project, item.widthMm, item.heightMm);
    const element: NewElement = {
      surface,
      ...frameOnFront(project, size.widthMm, size.heightMm),
      type: 'image',
      visualFile: libraryVisual(item.name),
    };
    add.mutate(element, {
      onSuccess: (result) => {
        setIsOpen(false);
        onAdded(newestNumber(result.project));
      },
    });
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
        <section aria-label={t('add.library')} className={styles.library}>
          <p className={styles.libraryTitle}>{t('add.library')}</p>
          {library.isPending && <p role="status">{t('add.libraryLoading')}</p>}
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
                          onClick={() => place(item)}
                          className={styles.libraryItem}
                        >
                          {/* le dessin, dans les couleurs du projet : sur son fond, de sa couleur */}
                          <svg
                            viewBox={`0 0 ${item.widthMm} ${item.heightMm}`}
                            aria-hidden="true"
                            className={styles.libraryPreview}
                            style={{ backgroundColor: project.colors.primary }}
                          >
                            <path
                              d={item.path}
                              fillRule="evenodd"
                              fill={project.colors[item.color]}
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
      )}
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </div>
  );
}
