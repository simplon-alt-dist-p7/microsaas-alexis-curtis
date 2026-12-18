import { useSortable } from '@dnd-kit/sortable';
import { useTranslations } from 'next-intl';
import { formatDuration } from '@/lib/duration';
import type { ListeningSide, ProjectTrack } from '../../project';
import TrackEditor from './TrackEditor';
import styles from './tracklist.module.scss';

type TrackItemProps = {
  projectId: number;
  track: ProjectTrack;
  // la place du titre sur sa face, à partir de 1
  number: number;
  isOpen: boolean;
  onToggle: () => void;
  onRemoved: (track: ProjectTrack) => void;
  onSideChanged: (track: ProjectTrack, side: ListeningSide) => void;
};

// Un titre de la liste (maquette : TrackRow). Sa poignée le déplace (dnd-kit) ; sa ligne est
// un bouton qui l'ouvre sur place, pour le modifier ou le supprimer, et aria-expanded dit
// s'il est ouvert.
export default function TrackItem({
  projectId,
  track,
  number,
  isOpen,
  onToggle,
  onRemoved,
  onSideChanged,
}: TrackItemProps) {
  const t = useTranslations('Tracklist');
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: track.id,
    // le rôle que lit un lecteur d'écran, dans la langue de la page
    attributes: { roleDescription: t('drag.roleDescription') },
  });
  // Pendant un déplacement, la ligne suit le pointeur : un décalage en pixels, calculé
  // par dnd-kit.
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
      className={styles.track}
      data-dragging={isDragging || undefined}
    >
      <div className={styles.trackRow}>
        {/* Seule la poignée déplace le titre : la ligne reste libre pour l'ouvrir. */}
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={styles.dragHandle}
          {...attributes}
          {...listeners}
        >
          <svg
            className={styles.dragIcon}
            viewBox="0 0 12 10"
            aria-hidden="true"
          >
            <path d="M0 1 H12 M0 5 H12 M0 9 H12" />
          </svg>
          <span className={styles.visuallyHidden}>
            {t('moveHandle', { title: track.title })}
          </span>
        </button>
        {/* Les espaces entre les parties font lire « 01 Ceremony Joy Division 4:23 » ; la
            mise en page, elle, ne les affiche pas. */}
        <button
          type="button"
          aria-expanded={isOpen}
          className={styles.trackButton}
          onClick={onToggle}
        >
          {/* Chaque face se numérote à partir de 01, comme sur la J-card. */}
          <span className={styles.trackNumber}>
            {String(number).padStart(2, '0')}
          </span>{' '}
          <span className={styles.trackMeta}>
            <span className={styles.trackTitle}>{track.title}</span>{' '}
            <span className={styles.trackArtist}>{track.artist}</span>
          </span>{' '}
          <span className={styles.trackDuration}>
            {formatDuration(track.durationSeconds)}
          </span>
        </button>
      </div>
      {isOpen && (
        <TrackEditor
          projectId={projectId}
          track={track}
          onRemoved={onRemoved}
          onSideChanged={onSideChanged}
        />
      )}
    </li>
  );
}
