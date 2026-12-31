import { useTranslations } from 'next-intl';
import { formatDuration } from '@/lib/duration';
import {
  LISTENING_SIDES,
  type ListeningSide,
  type Project,
} from '../../project';
import styles from './export.module.scss';

const SECONDS_PER_MINUTE = 60;

// Les titres d'une face et leur durée.
function sideContentOf(
  project: Project,
  side: ListeningSide,
): { trackCount: number; durationSeconds: number } {
  let trackCount = 0;
  let durationSeconds = 0;
  for (const track of project.tracks) {
    if (track.listeningSide === side) {
      trackCount += 1;
      durationSeconds += track.durationSeconds;
    }
  }
  return { trackCount, durationSeconds };
}

// Le projet en tête du récapitulatif (maquette D07) : son format, puis les titres et la durée de
// chaque face. Sur un téléphone, l'écran va droit aux choix de l'export (M09).
export default function ProjectSummary({
  project,
}: Readonly<{ project: Project }>) {
  const t = useTranslations('Export.summary');
  let totalSeconds = 0;
  for (const track of project.tracks) {
    totalSeconds += track.durationSeconds;
  }

  return (
    <div className={styles.projectSummary}>
      <div>
        <p className={styles.label}>{t('project')}</p>
        <p className={styles.projectTitle}>{project.title}</p>
        <p className={styles.projectFormat}>
          {t('format', {
            code: project.format.code,
            minutes: project.format.sideCapacitySeconds / SECONDS_PER_MINUTE,
          })}
        </p>
      </div>
      <div>
        <p className={styles.label}>{t('content')}</p>
        <dl className={styles.contentList}>
          {LISTENING_SIDES.map((side) => {
            const content = sideContentOf(project, side);
            return (
              <div key={side} className={styles.contentRow}>
                <dt>{t('side', { side })}</dt>
                <dd className={styles.contentValue}>
                  {t('sideContent', {
                    count: content.trackCount,
                    duration: formatDuration(content.durationSeconds),
                  })}
                </dd>
              </div>
            );
          })}
          <div className={styles.contentRow}>
            <dt>{t('totalDuration')}</dt>
            <dd className={styles.contentValue}>
              {formatDuration(totalSeconds)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
