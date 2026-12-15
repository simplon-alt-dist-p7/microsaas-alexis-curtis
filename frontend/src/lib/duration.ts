const SECONDS_PER_MINUTE = 60;

// Une durée en minutes et secondes (« 45:52 »). Les minutes continuent au-delà d'une heure,
// comme on compte une cassette : une C90 dure 90:00.
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
