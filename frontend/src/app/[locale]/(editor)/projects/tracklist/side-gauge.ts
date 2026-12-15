import type { ListeningSide } from '../../project';

// Sous cinq minutes libres, la place d'un titre moyen, une face est presque pleine
// (maquette : 4:52 restantes, presque pleine ; 9:16, de la place).
const NEARLY_FULL_SECONDS = 5 * 60;

export type SideState = 'room' | 'nearlyFull' | 'over';

export type SideGauge = {
  durationSeconds: number;
  // négatif quand les titres dépassent la durée de la face
  remainingSeconds: number;
  state: SideState;
};

// La jauge d'une face : la durée de ses titres, le temps qui reste et son état. Le front
// calcule ce qu'il affiche ; la répartition des titres sur les faces reste au back.
export function measureSide(
  tracks: readonly { durationSeconds: number; listeningSide: ListeningSide }[],
  side: ListeningSide,
  capacitySeconds: number,
): SideGauge {
  let durationSeconds = 0;
  for (const track of tracks) {
    if (track.listeningSide === side) {
      durationSeconds += track.durationSeconds;
    }
  }
  const remainingSeconds = capacitySeconds - durationSeconds;
  return {
    durationSeconds,
    remainingSeconds,
    state: stateOf(remainingSeconds),
  };
}

function stateOf(remainingSeconds: number): SideState {
  if (remainingSeconds < 0) {
    return 'over';
  }
  if (remainingSeconds < NEARLY_FULL_SECONDS) {
    return 'nearlyFull';
  }
  return 'room';
}
