'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useId, useState, type ReactNode } from 'react';
import Button from '@/components/Button/Button';
import ButtonLink from '@/components/Button/ButtonLink';
import { ApiError, UNAUTHORIZED } from '@/lib/api';
import { formatDuration } from '@/lib/duration';
import { focusOnMount } from '@/lib/focus';
import {
  fetchProject,
  LISTENING_SIDES,
  projectQueryKey,
  type ListeningSide,
} from '../../project';
import SideGauge from './SideGauge';
import { measureSide, overflowOfList } from './side-gauge';
import SideTrackList from './SideTrackList';
import AddTrackForm from './AddTrackForm';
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
        <div className={styles.listArea}>
          <p role="alert" className={styles.text}>
            {t('notFound')}
          </p>
        </div>
      </TracklistFrame>
    );
  }
  return <ProjectTracklist projectId={projectId} />;
}

function ProjectTracklist({ projectId }: Readonly<{ projectId: number }>) {
  const t = useTranslations('Tracklist');
  const [side, setSide] = useState<ListeningSide>('A');
  const gaugesTitleId = useId();
  // un seul titre ouvert à la fois
  const [openTrackId, setOpenTrackId] = useState<number | null>(null);
  // Le message d'un titre qui a quitté la liste de la face (supprimé, ou passé sur l'autre
  // face). Sa ligne a disparu avec son bouton : le message prend le focus, un lecteur
  // d'écran le lit, et le clavier repart de là. Son numéro en fait un nouvel élément à
  // chaque fois.
  const [listMessage, setListMessage] = useState<{
    number: number;
    text: string;
  } | null>(null);
  const projectQuery = useQuery({
    queryKey: projectQueryKey(projectId),
    queryFn: () => fetchProject(projectId),
  });

  function announce(text: string): void {
    setOpenTrackId(null);
    setListMessage((previous) => ({
      number: (previous?.number ?? 0) + 1,
      text,
    }));
  }

  // Le chargement et les refus prennent la place de la liste.
  let content: ReactNode;
  if (projectQuery.isPending) {
    content = (
      <div className={styles.listArea}>
        <p role="status" className={styles.muted}>
          {t('loading')}
        </p>
      </div>
    );
  } else if (
    projectQuery.error instanceof ApiError &&
    projectQuery.error.status === UNAUTHORIZED
  ) {
    // Pas de session : l'écran mène à la connexion.
    content = (
      <div className={styles.listArea}>
        <p className={styles.text}>{t('signInRequired')}</p>
        <ButtonLink href="/login" variant="primary">
          {t('signIn')}
        </ButtonLink>
      </div>
    );
  } else if (
    projectQuery.error instanceof ApiError &&
    projectQuery.error.status < 500
  ) {
    // 403 ou 404 : le même message, pour ne pas dire si le projet d'un autre existe.
    content = (
      <div className={styles.listArea}>
        <p role="alert" className={styles.text}>
          {t('notFound')}
        </p>
      </div>
    );
  } else if (projectQuery.isError) {
    content = (
      <div className={styles.listArea}>
        <p role="alert" className={styles.alert}>
          {t('failed')}
        </p>
        <Button variant="secondary" onClick={() => void projectQuery.refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  } else {
    const { project } = projectQuery.data;
    const sideTracks = project.tracks.filter(
      (track) => track.listeningSide === side,
    );
    const overflowSeconds = overflowOfList(
      project.tracks,
      project.format.sideCapacitySeconds,
    );
    const capacitySeconds = project.format.sideCapacitySeconds;
    // Trois blocs : la bascule des faces, la durée des faces, la liste. Sur un téléphone, ils
    // s'empilent dans cet ordre (M05) ; sur un grand écran, la durée des deux faces passe
    // dans une colonne à droite (D03).
    content = (
      <>
        <div className={styles.sidesArea}>
          <div
            role="group"
            aria-label={t('sidesLabel')}
            className={styles.sides}
          >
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
          {/* Une liste trop longue se dit quelle que soit la face affichée (US-05).
              Présent dès l'affichage, vide tant que la liste tient : un lecteur d'écran
              annonce le message quand il apparaît. */}
          <p role="status" className={styles.listOverflow}>
            {overflowSeconds > 0 &&
              t('listTooLong', { duration: formatDuration(overflowSeconds) })}
          </p>
        </div>
        {/* Une liste encore vide n'a rien à mesurer (maquette M05a). */}
        {project.tracks.length > 0 && (
          <aside aria-labelledby={gaugesTitleId} className={styles.gaugesArea}>
            <h2 id={gaugesTitleId} className={styles.gaugesTitle}>
              {t('gaugesTitle')}
            </h2>
            {/* Sur un téléphone, seule la jauge de la face affichée ; sur un grand
                écran, les deux. */}
            {LISTENING_SIDES.map((eachSide) => (
              <div
                key={eachSide}
                className={
                  eachSide === side ? styles.displayedGauge : styles.otherGauge
                }
              >
                <SideGauge
                  side={eachSide}
                  gauge={measureSide(project.tracks, eachSide, capacitySeconds)}
                  capacitySeconds={capacitySeconds}
                />
              </div>
            ))}
          </aside>
        )}
        <div className={styles.listArea}>
          {listMessage !== null && (
            <p
              key={listMessage.number}
              ref={focusOnMount}
              tabIndex={-1}
              className={styles.muted}
            >
              {listMessage.text}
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
            <SideTrackList
              projectId={projectId}
              side={side}
              tracks={sideTracks}
              openTrackId={openTrackId}
              onToggle={(trackId) =>
                setOpenTrackId(openTrackId === trackId ? null : trackId)
              }
              onRemoved={(removed) =>
                announce(t('removed', { title: removed.title }))
              }
              onSideChanged={(changed, newSide) =>
                announce(
                  t('movedToSide', { title: changed.title, side: newSide }),
                )
              }
            />
          )}
          {/* Après un ajout, l'écran montre la face où l'API a rangé le titre. */}
          <AddTrackForm
            projectId={projectId}
            startsOpen={project.tracks.length === 0}
            onAdded={setSide}
          />
        </div>
      </>
    );
  }

  return (
    <TracklistFrame projectTitle={projectQuery.data?.project.title ?? null}>
      {content}
    </TracklistFrame>
  );
}
