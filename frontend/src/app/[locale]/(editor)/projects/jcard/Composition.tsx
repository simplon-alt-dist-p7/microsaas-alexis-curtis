import { useTranslations } from 'next-intl';
import {
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import Button from '@/components/Button/Button';
import { useIsDesktop } from '@/lib/media';
import type { Project, Surface } from '../../project';
import AddElementMenu from './AddElementMenu';
import AddImageMenu from './AddImageMenu';
import ElementList from './ElementList';
import ElementProperties from './ElementProperties';
import styles from './jcard.module.scss';
import { PreviewSelection } from './PreviewElements';
import { useElementAlerts } from './useElementAlerts';
import { useElementName } from './useElementName';

type CompositionProps = {
  project: Project;
  // la face composée : la liste n'en montre que les éléments, et les nouveaux s'y posent
  surface: Surface;
  // au-dessus de l'aperçu, la bascule « Recto | Verso » de la J-card
  toggle?: ReactNode;
  // l'aperçu de la face et sa légende
  children: ReactNode;
  // les réglages de la pièce, dans la colonne de droite
  settings: ReactNode;
};

// La composition d'une pièce, commune à la J-card et aux étiquettes (maquettes D04, D05, M06,
// M07) : sur un grand écran, les outils, la liste des éléments et l'élément sélectionné à gauche,
// l'aperçu au centre, les réglages à droite ; sur un téléphone, les outils sous l'aperçu et
// l'élément sélectionné dans une feuille basse. La sélection est partagée avec l'aperçu par un
// contexte : il la montre, et un clic sur un élément la change.
export default function Composition({
  project,
  surface,
  toggle,
  children,
  settings,
}: Readonly<CompositionProps>) {
  const t = useTranslations('Jcard');
  const isDesktop = useIsDesktop();
  const nameOf = useElementName(project);
  const alertsOf = useElementAlerts(project);
  const elementsTitleId = useId();
  const selectedTitleId = useId();
  const sheetRef = useRef<HTMLDialogElement>(null);
  const removedRef = useRef<HTMLParagraphElement>(null);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [removedMessage, setRemovedMessage] = useState('');
  // sur un téléphone, la liste des éléments s'ouvre par son bouton (M06)
  const [isListOpen, setIsListOpen] = useState(false);
  // l'élément sélectionné, tant qu'il existe sur la face affichée : un élément supprimé, ou resté
  // sur l'autre face de la J-card, n'est plus sélectionné
  const selected = project.elements.find(
    (element) =>
      element.number === selectedNumber && element.surface === surface,
  );
  const shownNumber = selected === undefined ? null : selected.number;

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
            selectedNumber={shownNumber}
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
        {toggle}
        <PreviewSelection
          value={{
            selectedNumber: shownNumber,
            onSelectElement: selectElement,
          }}
        >
          {children}
        </PreviewSelection>
      </div>
      {!isDesktop && (
        <section
          aria-labelledby={elementsTitleId}
          className={styles.elementsMobile}
        >
          {/* Sur un téléphone, « + Texte », « + Image » et « Éléments » côte à côte, sous
              l'aperçu (M06) ; le choix de l'un s'ouvre en dessous. */}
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
              selectedNumber={shownNumber}
              onSelect={selectElement}
            />
          )}
          {removedStatus}
        </section>
      )}
      {settings}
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
