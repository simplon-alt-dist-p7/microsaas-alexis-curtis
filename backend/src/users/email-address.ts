// Une adresse se range sans espaces autour et en minuscules : une même adresse, quelle que
// soit sa casse, ne fait qu'un compte, à l'inscription comme à la connexion. Une valeur qui
// n'est pas du texte passe telle quelle, et la validation du DTO la refuse ensuite.
export function normalizeEmail(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}
