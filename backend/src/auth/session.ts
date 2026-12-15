// Durée d'une session : 30 jours (ARCHITECTURE § 5).
export const SESSION_VALIDITY_HOURS = 30 * 24;

// Une session ouverte, telle que la base la garde : l'empreinte de son jeton, jamais sa valeur.
export class Session {
  constructor(
    readonly userId: number,
    readonly tokenHash: string,
    readonly expirationDate: Date,
  ) {}

  // Valable jusqu'à sa date d'expiration, exclue.
  isExpired(now: Date): boolean {
    return now.getTime() >= this.expirationDate.getTime();
  }
}
