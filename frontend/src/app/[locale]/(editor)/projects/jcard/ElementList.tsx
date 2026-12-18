import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  isOnJcard,
  stackRankOf,
  updateElement,
  type Project,
  type ProjectElement,
  type Surface,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import styles from './jcard.module.scss';
import { jcardPanels, panelOf } from './jcard-shape';
import type { ElementAlerts } from './useElementAlerts';
import { useElementName } from './useElementName';
import { useFailureMessage } from './useFailureMessage';

// Un déplacement dans la pile : l'élément déplacé et celui dont il prend la place.
type ElementMove = { elementNumber: number; overNumber: number };

type ElementListProps = {
  project: Project;
  // la face affichée : la liste n'en montre que les éléments
  surface: Surface;
  alertsOf: (element: ProjectElement) => ElementAlerts;
  selectedNumber: number | null;
  onSelect: (elementNumber: number) => void;
};

// Les éléments de la face affichée, du dessus vers le fond, comme la liste de la maquette D04. Chacun se
// sélectionne d'un clic sur sa ligne, et passe devant ou derrière les autres par sa poignée
// (dnd-kit) : à la souris, au doigt ou au clavier, avec des annonces pour les lecteurs d'écran.
export default function ElementList({
  project,
  surface,
  alertsOf,
  selectedNumber,
  onSelect,
}: Readonly<ElementListProps>) {
  const t = useTranslations('Jcard');
  const nameOf = useElementName(project);
  const panels = jcardPanels(project);
  // Pendant l'envoi d'un déplacement, la liste montre déjà l'élément à sa nouvelle place.
  const [pendingOrder, setPendingOrder] = useState<number[] | null>(null);
  // L'élément prend le rang de celui dont il prend la place, lu au moment d'écrire.
  const move = useProjectWrite(
    project.id,
    (current, { elementNumber, overNumber }: ElementMove) =>
      updateElement(project.id, current.version, elementNumber, {
        stackRank: stackRankOf(current.project, overNumber),
      }),
  );
  const failureMessage = useFailureMessage(move.error);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  // les éléments arrivent du fond vers le dessus : la liste montre d'abord celui du dessus
  const surfaceElements = project.elements
    .filter((element) => element.surface === surface)
    .reverse();
  const elements =
    pendingOrder === null
      ? surfaceElements
      : inOrder(surfaceElements, pendingOrder);

  function indexOf(elementNumber: UniqueIdentifier): number {
    return elements.findIndex((element) => element.number === elementNumber);
  }

  function handleDragEnd({ active, over }: DragEndEvent): void {
    if (over === null || active.id === over.id) {
      return;
    }
    const reordered = arrayMove(elements, indexOf(active.id), indexOf(over.id));
    setPendingOrder(reordered.map((element) => element.number));
    // Les rappels de mutate ne suivent que le dernier envoi : l'ordre affiché redevient celui
    // de l'API quand le dernier déplacement est réglé, accepté ou refusé.
    move.mutate(
      { elementNumber: Number(active.id), overNumber: Number(over.id) },
      { onSettled: () => setPendingOrder(null) },
    );
  }

  // Le volet d'un élément de la J-card, qui suit son nom : le titre de la façade et celui du dos se
  // distinguent. null pour un élément sorti de la J-card, et sur une étiquette, qui n'a qu'un volet.
  function panelNameOf(element: ProjectElement): string | null {
    if (!isOnJcard(element)) {
      return null;
    }
    const panel = panelOf(element, panels);
    return panel === undefined ? null : t(`panels.${panel.kind}`);
  }

  // Les alertes d'un élément, en mots courts : la ligne les dit, pas seulement sa couleur.
  function alertLabelsOf(element: ProjectElement): string[] {
    const alerts = alertsOf(element);
    const labels: string[] = [];
    // à cheval sur un pli ou sur la fenêtre, un élément sort aussi de sa zone sûre : seul le plus
    // précis se dit
    if (alerts.crossesFold) {
      labels.push(t('alerts.crossesFold'));
    } else if (alerts.crossesWindow) {
      labels.push(t('alerts.crossesWindow'));
    } else if (alerts.leavesSafeArea) {
      labels.push(t('alerts.leavesSafeArea'));
    }
    if (alerts.lowResolution) {
      labels.push(t('alerts.lowResolution'));
    }
    if (alerts.textTooSmall) {
      labels.push(t('alerts.textTooSmall'));
    }
    return labels;
  }

  // Le nom complet d'un élément, volet compris : celui de sa poignée et des annonces.
  function labelOf(element: ProjectElement): string {
    const panelName = panelNameOf(element);
    return panelName === null
      ? nameOf(element)
      : `${nameOf(element)} · ${panelName}`;
  }

  // Ce qu'un lecteur d'écran entend pendant un déplacement, dans la langue de la page : dnd-kit
  // ne parle qu'anglais. La place 1 est le dessus de la pile.
  function nameOfNumber(elementNumber: UniqueIdentifier): string {
    const element = elements.find((each) => each.number === elementNumber);
    return element === undefined ? '' : labelOf(element);
  }
  const count = elements.length;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      t('elements.drag.start', {
        name: nameOfNumber(active.id),
        place: indexOf(active.id) + 1,
        count,
      }),
    onDragOver: ({ active, over }) =>
      over === null
        ? undefined
        : t('elements.drag.over', {
            name: nameOfNumber(active.id),
            place: indexOf(over.id) + 1,
            count,
          }),
    onDragEnd: ({ active, over }) =>
      over === null
        ? undefined
        : t('elements.drag.end', {
            name: nameOfNumber(active.id),
            place: indexOf(over.id) + 1,
            count,
          }),
    onDragCancel: ({ active }) =>
      t('elements.drag.cancel', { name: nameOfNumber(active.id) }),
  };

  return (
    <div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: t('elements.drag.instructions'),
          },
        }}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={elements.map((element) => element.number)}
          strategy={verticalListSortingStrategy}
        >
          <ul className={styles.elementList}>
            {elements.map((element) => (
              <ElementItem
                key={element.number}
                element={element}
                name={nameOf(element)}
                panelName={panelNameOf(element)}
                label={labelOf(element)}
                alertLabels={alertLabelsOf(element)}
                isSelected={element.number === selectedNumber}
                onSelect={() => onSelect(element.number)}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.settingsAlert}>
        {failureMessage}
      </p>
    </div>
  );
}

// Les éléments dans l'ordre donné par leurs numéros.
function inOrder(
  elements: ProjectElement[],
  order: number[],
): ProjectElement[] {
  const ordered: ProjectElement[] = [];
  for (const elementNumber of order) {
    const element = elements.find((each) => each.number === elementNumber);
    if (element !== undefined) {
      ordered.push(element);
    }
  }
  return ordered;
}

type ElementItemProps = {
  element: ProjectElement;
  // son nom, son volet (null s'il est sorti de la J-card), et les deux ensemble
  name: string;
  panelName: string | null;
  label: string;
  // ce qu'il faut signaler avant d'imprimer, en mots
  alertLabels: string[];
  isSelected: boolean;
  onSelect: () => void;
};

// Un élément de la liste : sa poignée le déplace, sa ligne le sélectionne (aria-pressed).
function ElementItem({
  element,
  name,
  panelName,
  label,
  alertLabels,
  isSelected,
  onSelect,
}: Readonly<ElementItemProps>) {
  const t = useTranslations('Jcard');
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: element.number,
    // le rôle que lit un lecteur d'écran, dans la langue de la page
    attributes: { roleDescription: t('elements.drag.roleDescription') },
  });
  // Pendant un déplacement, la ligne suit le pointeur : un décalage en pixels, calculé par dnd-kit.
  const style = {
    transform:
      transform === null
        ? undefined
        : `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={styles.elementItem}
      data-dragging={isDragging || undefined}
    >
      {/* Seule la poignée déplace l'élément : la ligne reste libre pour le sélectionner. */}
      <button
        type="button"
        ref={setActivatorNodeRef}
        className={styles.dragHandle}
        {...attributes}
        {...listeners}
      >
        <svg className={styles.dragIcon} viewBox="0 0 12 10" aria-hidden="true">
          <path d="M0 1 H12 M0 5 H12 M0 9 H12" />
        </svg>
        <span className={styles.visuallyHidden}>
          {t('elements.drag.handle', { name: label })}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={onSelect}
        className={styles.elementButton}
      >
        {name}
        {/* le séparateur reste hors de la balise du volet : il compte dans le nom du bouton,
            que lit un lecteur d'écran */}
        {panelName !== null && ' · '}
        {panelName !== null && (
          <span className={styles.elementPanel}>{panelName}</span>
        )}
        {alertLabels.length > 0 && ' · '}
        {alertLabels.length > 0 && (
          <span className={styles.elementAlert}>{alertLabels.join(' · ')}</span>
        )}
      </button>
    </li>
  );
}
