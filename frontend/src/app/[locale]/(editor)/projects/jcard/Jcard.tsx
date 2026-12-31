'use client';

import { useFormatter, useTranslations } from 'next-intl';
import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import Button from '@/components/Button/Button';
import { useIsDesktop } from '@/lib/media';
import EditorStep from '../../EditorStep';
import type { Project } from '../../project';
import AddElementMenu from './AddElementMenu';
import AddImageMenu from './AddImageMenu';
import ElementList from './ElementList';
import ElementProperties from './ElementProperties';
import styles from './jcard.module.scss';
import { JCARD_WIDTH_MM, jcardLengthMm } from './jcard-shape';
import JcardPreview from './JcardPreview';
import JcardSettings from './JcardSettings';
import SurfaceToggle, { type JcardSurface } from './SurfaceToggle';
import { hasAlert, useElementAlerts } from './useElementAlerts';
import { useElementName } from './useElementName';

// L'étape 2 de l'éditeur : la J-card du projet (maquettes M06, D04). Son recto et son verso, leurs
// éléments et les réglages de l'objet.
export default function Jcard() {
  return (
    <EditorStep step="jcard">
      {(project) => <ProjectJcard project={project} />}
    </EditorStep>
  );
}

function ProjectJcard({ project }: Readonly<{ project: Project }>) {
  const t = useTranslations('Jcard');
  const format = useFormatter();
  const isDesktop = useIsDesktop();
  const nameOf = useElementName(project);
  const alertsOf = useElementAlerts(project);
  const elementsTitleId = useId();
  const selectedTitleId = useId();
  const sheetRef = useRef<HTMLDialogElement>(null);
  const removedRef = useRef<HTMLParagraphElement>(null);
  // la face affichée : le recto et le verso se composent séparément
  const [surface, setSurface] = useState<JcardSurface>('jcard_front');
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [removedMessage, setRemovedMessage] = useState('');
  // sur un téléphone, la liste des éléments s'ouvre par son bouton (M06)
  const [isListOpen, setIsListOpen] = useState(false);
  // l'élément sélectionné, tant qu'il existe : un élément supprimé n'est plus sélectionné
  const selected = project.elements.find(
    (element) => element.number === selectedNumber,
  );
  const lengthMm = jcardLengthMm(project);
  // le rapport de la largeur à la longueur : sur un grand écran, la J-card tient dans la
  // hauteur de l'écran, quel que soit son nombre de volets
  const aspect = {
    '--jcard-aspect': JCARD_WIDTH_MM / lengthMm,
  } as CSSProperties;

  // Sélectionne un élément, depuis la liste ou d'un clic sur l'aperçu. Sur un téléphone, il
  // s'ouvre dans une feuille basse (M06c) ; sur un grand écran, sous la liste (D04).
  function selectElement(elementNumber: number): void {
    setRemovedMessage('');
    setSelectedNumber(elementNumber);
    if (!isDesktop) {
      sheetRef.current?.showModal();
    }
  }

  // L'élément supprimé quitte la liste : un message le dit et reçoit le focus, que le bouton
  // « Supprimer », disparu avec l'élément, ne peut plus garder.
  function handleRemoved(name: string): void {
    sheetRef.current?.close();
    setSelectedNumber(null);
    setRemovedMessage(t('elements.removed', { name }));
    removedRef.current?.focus();
  }

  // L'autre face s'affiche, sans élément sélectionné : ceux de la face quittée n'y sont plus.
  function changeSurface(newSurface: JcardSurface): void {
    setSurface(newSurface);
    setSelectedNumber(null);
    setRemovedMessage('');
  }

  // Un toucher sur le voile ferme la feuille, comme le panneau des préférences.
  function closeOnBackdropClick(event: MouseEvent<HTMLDialogElement>): void {
    if (event.target === event.currentTarget) {
      event.currentTarget.close();
    }
  }

  const removedStatus = (
    // tabIndex -1 : le message peut recevoir le focus sans entrer dans l'ordre de tabulation
    <p
      ref={removedRef}
      role="status"
      tabIndex={-1}
      className={styles.settingsStatus}
    >
      {removedMessage}
    </p>
  );

  return (
    <div className={styles.layout}>
      {isDesktop && (
        <section
          aria-labelledby={elementsTitleId}
          className={styles.elementsColumn}
        >
          <p className={styles.settingsLabel}>{t('add.title')}</p>
          {/* « + Texte » et « + Image » côte à côte ; le choix de l'un s'ouvre en dessous (D04a) */}
          <div className={styles.addTools}>
            <AddElementMenu
              project={project}
              surface={surface}
              onAdded={selectElement}
            />
            <AddImageMenu
              project={project}
              surface={surface}
              onAdded={selectElement}
            />
          </div>
          <h2 id={elementsTitleId} className={styles.settingsLabel}>
            {t('elements.title')}
          </h2>
          <ElementList
            project={project}
            surface={surface}
            alertsOf={alertsOf}
            selectedNumber={selectedNumber}
            onSelect={selectElement}
          />
          {removedStatus}
          {selected !== undefined && (
            <section
              aria-labelledby={selectedTitleId}
              className={styles.selectedElement}
            >
              <h3 id={selectedTitleId} className={styles.settingsLabel}>
                {t('elements.selected', { name: nameOf(selected) })}
              </h3>
              <ElementProperties
                key={selected.number}
                project={project}
                element={selected}
                alerts={alertsOf(selected)}
                onRemoved={() => handleRemoved(nameOf(selected))}
              />
            </section>
          )}
        </section>
      )}
      <div className={styles.previewArea}>
        <SurfaceToggle surface={surface} onChange={changeSurface} />
        <figure className={styles.figure} style={aspect}>
          <JcardPreview
            project={project}
            surface={surface}
            isFlagged={(element) => hasAlert(alertsOf(element))}
            selectedNumber={selectedNumber}
            onSelectElement={selectElement}
          />
          <figcaption className={styles.caption}>
            {t('caption', {
              insert: project.insertType,
              width: format.number(JCARD_WIDTH_MM),
              length: format.number(lengthMm, { maximumFractionDigits: 1 }),
              panelCount: project.panelCount,
            })}
          </figcaption>
        </figure>
      </div>
      {!isDesktop && (
        <section
          aria-labelledby={elementsTitleId}
          className={styles.elementsMobile}
        >
          {/* Sur un téléphone, « + Texte », « + Image » et « Éléments » côte à côte, sous la
              J-card (M06) ; le choix de l'un s'ouvre en dessous. */}
          <div className={`${styles.addTools} ${styles.mobileTools}`}>
            <AddElementMenu
              project={project}
              surface={surface}
              onAdded={selectElement}
            />
            <AddImageMenu
              project={project}
              surface={surface}
              onAdded={selectElement}
            />
            <button
              type="button"
              aria-expanded={isListOpen}
              onClick={() => setIsListOpen(!isListOpen)}
              className={styles.listToggle}
            >
              <span id={elementsTitleId}>{t('elements.title')}</span>
            </button>
          </div>
          {isListOpen && (
            <ElementList
              project={project}
              surface={surface}
              alertsOf={alertsOf}
              selectedNumber={selectedNumber}
              onSelect={selectElement}
            />
          )}
          {removedStatus}
        </section>
      )}
      <JcardSettings project={project} />
      {!isDesktop && (
        // La feuille basse est une fenêtre modale (<dialog>), comme le panneau des préférences :
        // Échap la ferme, et la page sous le voile reste inerte.
        <dialog
          ref={sheetRef}
          aria-labelledby={selectedTitleId}
          className={styles.sheet}
          onClick={closeOnBackdropClick}
          onClose={() => setSelectedNumber(null)}
        >
          {selected !== undefined && (
            <div className={styles.sheetContent}>
              <h2 id={selectedTitleId} className={styles.settingsLabel}>
                {t('elements.selected', { name: nameOf(selected) })}
              </h2>
              <ElementProperties
                key={selected.number}
                project={project}
                element={selected}
                alerts={alertsOf(selected)}
                onRemoved={() => handleRemoved(nameOf(selected))}
              >
                <Button
                  variant="primary"
                  onClick={() => sheetRef.current?.close()}
                >
                  {t('elements.done')}
                </Button>
              </ElementProperties>
            </div>
          )}
        </dialog>
      )}
    </div>
  );
}
