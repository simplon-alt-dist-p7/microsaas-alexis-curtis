// Les deux faces d'écoute d'une cassette. La base n'accepte qu'elles (contrainte t_tracks_listening_side_ck).
export type ListeningSide = 'A' | 'B';

// Vérifie qu'un texte, lu dans la base, est bien une face d'écoute.
export function isListeningSide(value: string): value is ListeningSide {
  return value === 'A' || value === 'B';
}
