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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { ApiError, PRECONDITION_FAILED, UNAUTHORIZED } from '@/lib/api';
import {
  positionOf,
  updateTrack,
  type ListeningSide,
  type ProjectTrack,
} from '../../project';
import { useProjectWrite } from '../../useProjectWrite';
import TrackItem from './TrackItem';
import styles from './tracklist.module.scss';

// Un déplacement : le titre déplacé et celui dont il prend la place.
type Move = { trackId: number; overTrackId: number };

// Les titres dans l'ordre donné par leurs identifiants.
function inOrder(tracks: ProjectTrack[], order: number[]): ProjectTrack[] {
  const ordered: ProjectTrack[] = [];
  for (const trackId of order) {
    const track = tracks.find((each) => each.id === trackId);
    if (track !== undefined) {
      ordered.push(track);
    }
  }
  return ordered;
}

type SideTrackListProps = {
  projectId: number;
  // la face affichée, qui nomme la liste
  side: ListeningSide;
  // les titres de la face, dans l'ordre de la liste
  tracks: ProjectTrack[];
  openTrackId: number | null;
  onToggle: (trackId: number) => void;
  onRemoved: (track: ProjectTrack) => void;
  onSideChanged: (track: ProjectTrack, side: ListeningSide) => void;
};

// La liste d'une face. Ses titres se déplacent par glisser-déposer (dnd-kit) : à la souris,
// au doigt ou au clavier, avec des annonces pour les lecteurs d'écran.
export default function SideTrackList({
  projectId,
  side,
  tracks,
  openTrackId,
  onToggle,
  onRemoved,
  onSideChanged,
}: SideTrackListProps) {
  const t = useTranslations('Tracklist');
  // « Se connecter » est commun aux étapes de l'éditeur
  const tEditor = useTranslations('Editor');
  // Pendant l'envoi d'un déplacement, la liste montre déjà le titre à sa nouvelle place,
  // plutôt que de le faire revenir un instant à l'ancienne.
  const [pendingOrder, setPendingOrder] = useState<number[] | null>(null);
  // Les deux titres se désignent par leur identifiant ; leurs positions se lisent au moment
  // d'écrire, une écriture précédente ayant pu les changer.
  const move = useProjectWrite(
    projectId,
    (current, { trackId, overTrackId }: Move) =>
      updateTrack(
        projectId,
        current.version,
        positionOf(current.project, trackId),
        { position: positionOf(current.project, overTrackId) },
      ),
  );
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const displayedTracks =
    pendingOrder === null ? tracks : inOrder(tracks, pendingOrder);

  function indexOf(trackId: UniqueIdentifier): number {
    return displayedTracks.findIndex((track) => track.id === trackId);
  }

  function handleDragEnd({ active, over }: DragEndEvent): void {
    if (over === null || active.id === over.id) {
      return;
    }
    const reordered = arrayMove(
      displayedTracks,
      indexOf(active.id),
      indexOf(over.id),
    );
    setPendingOrder(reordered.map((track) => track.id));
    // Les rappels de mutate ne suivent que le dernier envoi : l'ordre affiché redevient
    // celui de l'API quand le dernier déplacement est réglé, accepté ou refusé.
    move.mutate(
      { trackId: Number(active.id), overTrackId: Number(over.id) },
      { onSettled: () => setPendingOrder(null) },
    );
  }

  // Ce qu'un lecteur d'écran entend pendant un déplacement, dans la langue de la page :
  // dnd-kit ne parle qu'anglais. La place est le numéro affiché sur la face.
  function titleOf(trackId: UniqueIdentifier): string {
    return displayedTracks.find((track) => track.id === trackId)?.title ?? '';
  }
  const count = displayedTracks.length;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      t('drag.start', {
        title: titleOf(active.id),
        place: indexOf(active.id) + 1,
        count,
      }),
    onDragOver: ({ active, over }) =>
      over === null
        ? undefined
        : t('drag.over', {
            title: titleOf(active.id),
            place: indexOf(over.id) + 1,
            count,
          }),
    onDragEnd: ({ active, over }) =>
      over === null
        ? undefined
        : t('drag.end', {
            title: titleOf(active.id),
            place: indexOf(over.id) + 1,
            count,
          }),
    onDragCancel: ({ active }) =>
      t('drag.cancel', { title: titleOf(active.id) }),
  };

  const { error } = move;
  const isUnauthorized =
    error instanceof ApiError && error.status === UNAUTHORIZED;
  // Le message d'un refus de l'API, vide tant qu'il n'y en a pas.
  let moveError = '';
  if (isUnauthorized) {
    moveError = t('errors.signInRequired');
  } else if (
    error instanceof ApiError &&
    error.status === PRECONDITION_FAILED
  ) {
    moveError = t('errors.editConflict');
  } else if (move.isError) {
    moveError = t('errors.moveFailed');
  }

  return (
    <div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: t('drag.instructions') },
        }}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={displayedTracks.map((track) => track.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol
            aria-label={t('tracksOfSide', { side })}
            className={styles.tracks}
          >
            {displayedTracks.map((track, index) => (
              <TrackItem
                key={track.id}
                projectId={projectId}
                track={track}
                number={index + 1}
                isOpen={openTrackId === track.id}
                onToggle={() => onToggle(track.id)}
                onRemoved={onRemoved}
                onSideChanged={onSideChanged}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {/* Présent dès l'affichage, vide : un lecteur d'écran annonce le texte qui y apparaît. */}
      <p role="alert" className={styles.moveAlert}>
        {moveError}
      </p>
      {isUnauthorized && (
        <Link href="/login" className={styles.link}>
          {tEditor('signIn')}
        </Link>
      )}
    </div>
  );
}
