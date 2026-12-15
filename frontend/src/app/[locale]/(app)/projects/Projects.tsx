'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import Button from '@/components/Button/Button';
import ButtonLink from '@/components/Button/ButtonLink';
import Preferences from '@/components/Preferences/Preferences';
import { ApiError, UNAUTHORIZED } from '@/lib/api';
import EmptyProjects from './EmptyProjects';
import ProjectCard from './ProjectCard';
import {
  fetchProjects,
  PROJECT_FILTERS,
  type ProjectFilter,
} from './project-list';
import styles from './projects.module.scss';

// L'écran « Mes projets » : les projets de l'utilisateur, filtrés, page par page.
export default function Projects() {
  const t = useTranslations('Projects');
  const [filter, setFilter] = useState<ProjectFilter>('all');
  const [page, setPage] = useState(1);
  const projects = useQuery({
    queryKey: ['projects', filter, page],
    queryFn: () => fetchProjects(filter, page),
    // Le temps de lire un autre filtre ou une autre page, la liste affichée reste à l'écran.
    placeholderData: keepPreviousData,
  });

  // Un autre filtre repart de sa première page.
  function chooseFilter(chosenFilter: ProjectFilter): void {
    setFilter(chosenFilter);
    setPage(1);
  }

  let content: ReactNode;
  let showsNewProjectBar = false;
  if (projects.isPending) {
    content = (
      <p role="status" className={styles.muted}>
        {t('loading')}
      </p>
    );
  } else if (
    projects.error instanceof ApiError &&
    projects.error.status === UNAUTHORIZED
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
  } else if (projects.isError) {
    content = (
      <>
        <p role="alert" className={styles.alert}>
          {t('failed')}
        </p>
        <Button variant="secondary" onClick={() => void projects.refetch()}>
          {t('retry')}
        </Button>
      </>
    );
  } else if (projects.data.counts.all === 0) {
    content = <EmptyProjects />;
  } else {
    const { data } = projects;
    showsNewProjectBar = true;
    content = (
      <>
        <div
          role="group"
          aria-label={t('filtersLabel')}
          className={styles.tabs}
        >
          {PROJECT_FILTERS.map((eachFilter) => (
            <button
              key={eachFilter}
              type="button"
              aria-pressed={eachFilter === filter}
              className={styles.tab}
              onClick={() => chooseFilter(eachFilter)}
            >
              {t(`filters.${eachFilter}`, { count: data.counts[eachFilter] })}
            </button>
          ))}
        </div>
        {data.projects.length === 0 ? (
          <p className={styles.muted}>{t('emptyFilter')}</p>
        ) : (
          <ul className={styles.cards}>
            {data.projects.map((project) => (
              <li key={project.id}>
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>
        )}
        {data.pageCount > 1 && (
          <nav aria-label={t('pagesLabel')} className={styles.pages}>
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              {t('previousPage')}
            </Button>
            <p className={styles.data}>
              {t('pageOf', { page, pageCount: data.pageCount })}
            </p>
            <Button
              variant="secondary"
              disabled={page === data.pageCount}
              onClick={() => setPage(page + 1)}
            >
              {t('nextPage')}
            </Button>
          </nav>
        )}
      </>
    );
  }

  // Une seule grille pour les deux formats : sur un téléphone, le contenu puis le bouton,
  // collé en bas de l'écran ; sur un grand écran, le titre, les préférences et le bouton en
  // tête, puis le contenu (maquettes M03 et D02). Un seul bouton dans la page, donc un seul
  // pour un lecteur d'écran.
  return (
    <main id="main" className={styles.main}>
      <h1 className={styles.pageTitle}>{t('title')}</h1>
      {/* Sur un téléphone, les préférences sont dans la barre du haut. */}
      <div className={styles.desktopPreferences}>
        <Preferences />
      </div>
      {showsNewProjectBar && (
        <div className={styles.newProjectBar}>
          <ButtonLink href="/projects/new" variant="primary">
            {t('newProject')}
          </ButtonLink>
        </div>
      )}
      <div className={styles.content}>{content}</div>
    </main>
  );
}
