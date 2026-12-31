import { useTranslations } from 'next-intl';
import { formatDuration } from '@/lib/duration';
import type { ListeningSide } from '../../project';
import type { SideGauge as Gauge } from './side-gauge';
import styles from './tracklist.module.scss';

// La jauge d'une face (maquette : CapacityGauge). Son état s'écrit en toutes lettres, pas
// seulement en couleur (DESIGN § 1.3) : la barre n'en est que l'image.
export default function SideGauge({
  side,
  gauge,
  capacitySeconds,
}: Readonly<{ side: ListeningSide; gauge: Gauge; capacitySeconds: number }>) {
  const t = useTranslations('Tracklist');
  // la barre s'arrête à la capacité de la face, même en cas de dépassement
  const fillPercent =
    Math.min(gauge.durationSeconds / capacitySeconds, 1) * 100;

  let message: string;
  if (gauge.state === 'over') {
    message = t('over', { duration: formatDuration(-gauge.remainingSeconds) });
  } else if (gauge.state === 'nearlyFull') {
    message = t('nearlyFull', {
      duration: formatDuration(gauge.remainingSeconds),
    });
  } else {
    message = t('room', { duration: formatDuration(gauge.remainingSeconds) });
  }

  return (
    <div className={styles.gauge} data-state={gauge.state}>
      <div className={styles.gaugeHead}>
        <p className={styles.gaugeSide}>{t(`sides.${side}`)}</p>
        <p className={styles.gaugeDuration}>
          {t('sideDuration', {
            duration: formatDuration(gauge.durationSeconds),
            capacity: formatDuration(capacitySeconds),
          })}
        </p>
      </div>
      <div className={styles.gaugeTrack} aria-hidden="true">
        {/* La largeur vient des durées : une donnée, pas une mesure de la charte. */}
        <div
          className={styles.gaugeFill}
          style={{ width: `${fillPercent}%` }}
        />
      </div>
      <p className={styles.gaugeMessage}>{message}</p>
    </div>
  );
}
