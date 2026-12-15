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

// Une cassette a deux faces.
const SIDES_PER_CASSETTE = 2;

// Ce que toute la liste a de trop pour la cassette, en secondes : zéro ou moins quand elle
// tient sur ses deux faces. Une face peut déborder sans que la liste dépasse : il suffit
// alors de changer des titres de face.
export function overflowOfList(
  tracks: readonly { durationSeconds: number }[],
  sideCapacitySeconds: number,
): number {
  let totalSeconds = 0;
  for (const track of tracks) {
    totalSeconds += track.durationSeconds;
  }
  return totalSeconds - SIDES_PER_CASSETTE * sideCapacitySeconds;
}
