import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  addElement,
  DISPLAYED_DATA,
  type DisplayedData,
  type NewElement,
  type Project,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import { frameOnFront, newestNumber } from './new-element-frame';
import type { JcardSurface } from './SurfaceToggle';
import { useFailureMessage } from './useFailureMessage';

// Un nouvel élément : 60 × 10 mm, au milieu de la façade de la face affichée.
const NEW_ELEMENT_WIDTH_MM = 60;
const NEW_ELEMENT_HEIGHT_MM = 10;

type AddElementMenuProps = {
  project: Project;
  surface: JcardSurface;
  // l'élément posé, pour qu'il soit sélectionné aussitôt
  onAdded: (elementNumber: number) => void;
};

// « + Texte » (maquette D04) ouvre un choix : un texte libre, ou un bloc lié qui affiche une donnée
// du projet, sans ressaisie. Une même donnée peut s'afficher plusieurs fois (SPECS § 2.2).
export default function AddElementMenu({
  project,
  surface,
  onAdded,
}: Readonly<AddElementMenuProps>) {
  const t = useTranslations('Jcard');
  const [isOpen, setIsOpen] = useState(false);
  const add = useProjectWrite(project.id, (current, element: NewElement) =>
    addElement(project.id, current.version, element),
  );
  const failureMessage = useFailureMessage(add.error);

  function newFrame() {
    return {
      surface,
      ...frameOnFront(project, NEW_ELEMENT_WIDTH_MM, NEW_ELEMENT_HEIGHT_MM),
    };
  }

  // Le nouvel élément se sélectionne aussitôt.
  function place(element: NewElement): void {
    add.mutate(element, {
      onSuccess: (result) => {
        setIsOpen(false);
        onAdded(newestNumber(result.project));
      },
    });
  }

  function addText(): void {
    place({ ...newFrame(), type: 'text', content: t('add.newText') });
  }

  function addLinkedBlock(displayedData: DisplayedData): void {
    place({ ...newFrame(), type: 'linked_block', displayedData });
  }

  return (
    <div className={styles.addMenu}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={styles.addButton}
      >
        {t('add.text')}
      </button>
      {isOpen && (
        <ul className={styles.addOptions}>
          <li>
            <button
              type="button"
              disabled={add.isPending}
              onClick={addText}
              className={styles.addOption}
            >
              {t('add.options.text')}
            </button>
          </li>
          {DISPLAYED_DATA.map((displayedData) => (
            <li key={displayedData}>
              <button
                type="button"
                disabled={add.isPending}
                onClick={() => addLinkedBlock(displayedData)}
                className={styles.addOption}
              >
                {t(`add.options.${displayedData}`)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </div>
  );
}
