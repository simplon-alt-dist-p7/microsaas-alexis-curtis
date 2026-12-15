import { formatDuration } from '@/lib/duration';
import type { ProjectTrack } from '../../project';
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
};

// Un titre de la liste (maquette : TrackRow). Sa ligne est un bouton qui l'ouvre sur place,
// pour le modifier ou le supprimer ; aria-expanded dit s'il est ouvert.
export default function TrackItem({
  projectId,
  track,
  number,
  isOpen,
  onToggle,
  onRemoved,
}: TrackItemProps) {
  return (
    <li className={styles.track}>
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
      {isOpen && (
        <TrackEditor
          projectId={projectId}
          track={track}
          onRemoved={onRemoved}
        />
      )}
    </li>
  );
}
