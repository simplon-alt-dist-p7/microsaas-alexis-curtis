'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import Button from '@/components/Button/Button';
import ButtonLink from '@/components/Button/ButtonLink';
import { ApiError, UNAUTHORIZED } from '@/lib/api';
import EditorFrame from './EditorFrame';
import styles from './EditorFrame.module.scss';
import type { EditorStepKey } from './editor-steps';
import { fetchProject, projectQueryKey, type Project } from './project';

// L'identifiant du projet, lu dans l'adresse (?id=767) : un entier positif, sinon aucun.
function readProjectId(value: string | null): number | null {
  if (value === null || !/^[1-9][0-9]*$/.test(value)) {
    return null;
  }
  return Number(value);
}

// Une étape de l'éditeur, dans son cadre. Les pages sont générées au build ; le projet, propre
// à chaque utilisateur, se lit ici, dans le navigateur. Une fois le projet lu, l'étape le reçoit
// et dessine son contenu : children est la fonction qui le dessine.
export default function EditorStep({
  step,
  children,
}: Readonly<{
  step: EditorStepKey;
  children: (project: Project) => ReactNode;
}>) {
  const t = useTranslations('Editor');
  const projectId = readProjectId(useSearchParams().get('id'));

  // Une adresse sans identifiant valable ne mène à aucun projet : rien à demander à l'API.
  if (projectId === null) {
    return (
      <EditorFrame step={step} projectId={null} projectTitle={null}>
        <div className={styles.status}>
          <p role="alert" className={styles.statusText}>
            {t('notFound')}
          </p>
        </div>
      </EditorFrame>
    );
  }
  return (
    <ProjectStep step={step} projectId={projectId}>
      {children}
    </ProjectStep>
  );
}

function ProjectStep({
  step,
  projectId,
  children,
}: Readonly<{
  step: EditorStepKey;
  projectId: number;
  children: (project: Project) => ReactNode;
}>) {
  const t = useTranslations('Editor');
  const projectQuery = useQuery({
    queryKey: projectQueryKey(projectId),
    queryFn: () => fetchProject(projectId),
  });

  // Le chargement et les refus prennent la place du contenu de l'étape.
  let content: ReactNode;
  if (projectQuery.isPending) {
    content = (
      <div className={styles.status}>
        <p role="status" className={styles.statusMuted}>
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
      <div className={styles.status}>
        <p className={styles.statusText}>{t('signInRequired')}</p>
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
      <div className={styles.status}>
        <p role="alert" className={styles.statusText}>
          {t('notFound')}
        </p>
      </div>
    );
  } else if (projectQuery.isError) {
    content = (
      <div className={styles.status}>
        <p role="alert" className={styles.statusAlert}>
          {t('failed')}
        </p>
        <Button variant="secondary" onClick={() => void projectQuery.refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  } else {
    content = children(projectQuery.data.project);
  }

  return (
    <EditorFrame
      step={step}
      projectId={projectId}
      projectTitle={projectQuery.data?.project.title ?? null}
    >
      {content}
    </EditorFrame>
  );
}
