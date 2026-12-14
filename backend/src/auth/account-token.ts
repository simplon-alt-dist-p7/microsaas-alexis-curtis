import { createHash, randomBytes } from 'node:crypto';

// Durée de validité du lien de confirmation de l'adresse (ARCHITECTURE § 5).
export const EMAIL_CONFIRMATION_VALIDITY_HOURS = 24;

// 32 octets aléatoires, soit 256 bits : impossible à deviner.
const TOKEN_BYTES = 32;
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

export type NewAccountToken = {
  // la valeur en clair part dans le lien de l'e-mail, et nulle part ailleurs
  value: string;
  // la base n'en garde que l'empreinte : lue dans la base, elle ne permet pas de refaire le lien
  tokenHash: string;
  expirationDate: Date;
};

// Tire un jeton à usage unique, envoyé par e-mail.
export function createAccountToken(validityHours: number): NewAccountToken {
  const value = randomBytes(TOKEN_BYTES).toString('base64url');
  return {
    value,
    tokenHash: hashAccountToken(value),
    expirationDate: new Date(
      Date.now() + validityHours * MILLISECONDS_PER_HOUR,
    ),
  };
}

// SHA-256 suffit ici, contrairement aux mots de passe : un jeton long et aléatoire
// ne se devine pas, une empreinte rapide le protège déjà.
export function hashAccountToken(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
