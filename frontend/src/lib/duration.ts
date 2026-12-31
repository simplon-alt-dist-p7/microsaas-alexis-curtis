const SECONDS_PER_MINUTE = 60;

// Une durée en minutes et secondes (« 45:52 »). Les minutes continuent au-delà d'une heure,
// comme on compte une cassette : une C90 dure 90:00.
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// Une durée saisie en minutes et secondes (« 4:23 »), en secondes ; null si elle est mal
// écrite. Les secondes ont deux chiffres, de 00 à 59 ; les minutes, un à trois chiffres.
const DURATION_PATTERN = /^(\d{1,3}):([0-5]\d)$/;

export function parseDuration(text: string): number | null {
  const match = DURATION_PATTERN.exec(text.trim());
  if (match === null) {
    return null;
  }
  return Number(match[1]) * SECONDS_PER_MINUTE + Number(match[2]);
}
