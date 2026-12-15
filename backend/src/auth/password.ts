import { argon2id, hash, verify, type HashOptions } from 'argon2';

// Argon2id avec le réglage minimal recommandé par l'OWASP : 19 Mio de mémoire, 2 passes, 1 fil.
// Lent exprès : chaque mot de passe essayé par un attaquant lui coûte autant.
const PASSWORD_HASH_OPTIONS: HashOptions = {
  type: argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

export function hashPassword(password: string): Promise<string> {
  return hash(password, PASSWORD_HASH_OPTIONS);
}

// Les réglages sont lus dans l'empreinte elle-même : une empreinte ancienne reste
// vérifiable même si PASSWORD_HASH_OPTIONS change un jour.
export function verifyPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  return verify(passwordHash, password);
}
