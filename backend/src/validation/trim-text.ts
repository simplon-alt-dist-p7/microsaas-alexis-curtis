// Retire les espaces autour d'un texte saisi : un champ fait d'espaces devient vide, et la
// validation du DTO le refuse. Une valeur qui n'est pas du texte passe telle quelle.
export function trimText(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}
