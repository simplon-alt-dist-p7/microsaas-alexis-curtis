import { createHash, randomBytes } from 'node:crypto';

// 32 octets aléatoires, soit 256 bits : impossible à deviner.
const TOKEN_BYTES = 32;
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

export type NewSecretToken = {
  // la valeur en clair part chez l'utilisateur (lien d'un e-mail, cookie de session), et nulle part ailleurs
  value: string;
  // la base n'en garde que l'empreinte : lue dans la base, elle ne permet pas de retrouver la valeur
  tokenHash: string;
  expirationDate: Date;
};

// Tire un jeton secret à durée limitée : jeton envoyé par e-mail ou jeton de session.
export function createSecretToken(validityHours: number): NewSecretToken {
  const value = randomBytes(TOKEN_BYTES).toString('base64url');
  return {
    value,
    tokenHash: hashSecretToken(value),
    expirationDate: new Date(
      Date.now() + validityHours * MILLISECONDS_PER_HOUR,
    ),
  };
}

// SHA-256 suffit ici, contrairement aux mots de passe : un jeton long et aléatoire
// ne se devine pas, une empreinte rapide le protège déjà.
export function hashSecretToken(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
