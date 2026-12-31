// Dans un PATCH, un champ n'est vérifié que s'il est envoyé. @IsOptional laisserait aussi passer
// null, qui n'est pas une absence : avec cette condition (@ValidateIf), null est vérifié, donc
// refusé.
export function isSent(_changes: object, value: unknown): boolean {
  return value !== undefined;
}
