// Durée de validité du lien de confirmation de l'adresse (ARCHITECTURE § 5).
export const EMAIL_CONFIRMATION_VALIDITY_HOURS = 24;

// Les usages d'un jeton. La base n'accepte qu'eux (contrainte t_account_tokens_token_purpose_ck).
export type AccountTokenPurpose =
  'email_confirmation' | 'password_reset' | 'email_change';

// Un jeton à usage unique tel que la base le garde : son empreinte, jamais sa valeur.
export class AccountToken {
  constructor(
    readonly userId: number,
    readonly purpose: AccountTokenPurpose,
    readonly tokenHash: string,
    readonly expirationDate: Date,
  ) {}

  // Valable jusqu'à sa date d'expiration, exclue.
  isExpired(now: Date): boolean {
    return now.getTime() >= this.expirationDate.getTime();
  }
}
