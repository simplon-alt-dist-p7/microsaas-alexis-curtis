'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import Button from '@/components/Button/Button';
import ButtonLink from '@/components/Button/ButtonLink';
import { ApiError, UNAUTHORIZED } from '@/lib/api';
import { focusOnMount } from '@/lib/focus';
import {
  fetchProject,
  LISTENING_SIDES,
  projectQueryKey,
  type ListeningSide,
  type ProjectTrack,
} from '../../project';
import SideGauge from './SideGauge';
import { measureSide } from './side-gauge';
import AddTrackForm from './AddTrackForm';
import TrackItem from './TrackItem';
import styles from './tracklist.module.scss';
import TracklistFrame from './TracklistFrame';

// L'identifiant du projet, lu dans l'adresse (?id=767) : un entier positif, sinon aucun.
function readProjectId(value: string | null): number | null {
  if (value === null || !/^[1-9][0-9]*$/.test(value)) {
    return null;
  }
  return Number(value);
}

// L'étape 1 de l'éditeur : la liste des titres du projet, face par face (maquette M05).
// La page est générée au build ; le projet, propre à chaque utilisateur, se lit ici, dans
// le navigateur.
export default function Tracklist() {
  const t = useTranslations('Tracklist');
  const projectId = readProjectId(useSearchParams().get('id'));

  // Une adresse sans identifiant valable ne mène à aucun projet : rien à demander à l'API.
  if (projectId === null) {
    return (
      <TracklistFrame projectTitle={null}>
        <p role="alert" className={styles.text}>
          {t('notFound')}
        </p>
      </TracklistFrame>
    );
  }
  return <ProjectTracklist projectId={projectId} />;
}

function ProjectTracklist({ projectId }: Readonly<{ projectId: number }>) {
  const t = useTranslations('Tracklist');
  const [side, setSide] = useState<ListeningSide>('A');
  // un seul titre ouvert à la fois
  const [openTrackId, setOpenTrackId] = useState<number | null>(null);
  const [removedTrack, setRemovedTrack] = useState<ProjectTrack | null>(null);
  const projectQuery = useQuery({
    queryKey: projectQueryKey(projectId),
    queryFn: () => fetchProject(projectId),
  });

  let content: ReactNode;
  if (projectQuery.isPending) {
    content = (
      <p role="status" className={styles.muted}>
        {t('loading')}
      </p>
    );
  } else if (
    projectQuery.error instanceof ApiError &&
    projectQuery.error.status === UNAUTHORIZED
  ) {
    // Pas de session : l'écran mène à la connexion.
    content = (
      <>
        <p className={styles.text}>{t('signInRequired')}</p>
        <ButtonLink href="/login" variant="primary">
          {t('signIn')}
        </ButtonLink>
      </>
    );
  } else if (
    projectQuery.error instanceof ApiError &&
    projectQuery.error.status < 500
  ) {
    // 403 ou 404 : le même message, pour ne pas dire si le projet d'un autre existe.
    content = (
      <p role="alert" className={styles.text}>
        {t('notFound')}
      </p>
    );
  } else if (projectQuery.isError) {
    content = (
      <>
        <p role="alert" className={styles.alert}>
          {t('failed')}
        </p>
        <Button variant="secondary" onClick={() => void projectQuery.refetch()}>
          {t('retry')}
        </Button>
      </>
    );
  } else {
    const { project } = projectQuery.data;
    const sideTracks = project.tracks.filter(
      (track) => track.listeningSide === side,
    );
    content = (
      <>
        <div role="group" aria-label={t('sidesLabel')} className={styles.sides}>
          {LISTENING_SIDES.map((eachSide) => (
            <button
              key={eachSide}
              type="button"
              aria-pressed={eachSide === side}
              className={styles.side}
              onClick={() => setSide(eachSide)}
            >
              {t(`sides.${eachSide}`)}
            </button>
          ))}
        </div>
        {/* Une liste encore vide n'a rien à mesurer (maquette M05a). */}
        {project.tracks.length > 0 && (
          <SideGauge
            side={side}
            gauge={measureSide(
              project.tracks,
              side,
              project.format.sideCapacitySeconds,
            )}
            capacitySeconds={project.format.sideCapacitySeconds}
          />
        )}
        {/* La ligne supprimée a disparu avec son bouton : le message prend le focus, un
            lecteur d'écran le lit, et le clavier repart de là. La key en fait un message
            neuf à chaque suppression. */}
        {removedTrack !== null && (
          <p
            key={removedTrack.id}
            ref={focusOnMount}
            tabIndex={-1}
            className={styles.muted}
          >
            {t('removed', { title: removedTrack.title })}
          </p>
        )}
        {sideTracks.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>
              {project.tracks.length === 0 ? t('emptyTitle') : t('emptySide')}
            </p>
            {project.tracks.length === 0 && (
              <p className={styles.muted}>{t('emptyText')}</p>
            )}
          </div>
        ) : (
          <ol className={styles.tracks}>
            {sideTracks.map((track, index) => (
              <TrackItem
                key={track.id}
                projectId={projectId}
                track={track}
                number={index + 1}
                isOpen={openTrackId === track.id}
                onToggle={() =>
                  setOpenTrackId(openTrackId === track.id ? null : track.id)
                }
                onRemoved={(removed) => {
                  setOpenTrackId(null);
                  setRemovedTrack(removed);
                }}
              />
            ))}
          </ol>
        )}
        {/* Après un ajout, l'écran montre la face où l'API a rangé le titre. */}
        <AddTrackForm
          projectId={projectId}
          startsOpen={project.tracks.length === 0}
          onAdded={setSide}
        />
      </>
    );
  }

  return (
    <TracklistFrame projectTitle={projectQuery.data?.project.title ?? null}>
      {content}
    </TracklistFrame>
  );
}
