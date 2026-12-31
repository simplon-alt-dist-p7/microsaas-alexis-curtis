import { useFormatter, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { formatDuration } from '@/lib/duration';
import type { ProjectSummary } from './project-list';
import styles from './projects.module.scss';

// La carte d'un projet : sa pochette, son titre, sa date de création, sa liste et son état.
// Son titre ouvre le projet à sa liste des titres, l'étape 1.
export default function ProjectCard({
  project,
}: Readonly<{ project: ProjectSummary }>) {
  const t = useTranslations('Projects');
  const format = useFormatter();
  const { colors } = project;

  return (
    <article className={styles.card}>
      {/* La pochette prend les couleurs de la J-card du projet : l'aperçu d'un objet
          imprimé garde ses vraies couleurs, quel que soit le thème (DESIGN, principe 4). */}
      <div
        className={styles.cover}
        style={{ backgroundColor: colors.primary, color: colors.secondary }}
      >
        <span
          className={styles.coverBar}
          style={{ backgroundColor: colors.accent }}
        />
        <span className={styles.coverFormat}>{project.formatCode}</span>
      </div>
      <div className={styles.meta}>
        <h2 className={styles.cardTitle}>
          <Link
            href={`/projects/tracklist?id=${project.id}`}
            className={styles.cardLink}
          >
            {project.title}
          </Link>
        </h2>
        <p className={styles.muted}>
          {t('created', {
            date: format.dateTime(new Date(project.creationDate), {
              dateStyle: 'long',
            }),
          })}
        </p>
        <p className={styles.data}>
          {t('tracksAndDuration', {
            count: project.trackCount,
            duration: formatDuration(project.totalDurationSeconds),
          })}
        </p>
      </div>
      <p className={project.isReady ? styles.readyBadge : styles.draftBadge}>
        {project.isReady ? t('ready') : t('draft')}
      </p>
    </article>
  );
}
