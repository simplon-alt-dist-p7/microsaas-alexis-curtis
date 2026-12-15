import type * as z from 'zod';

// Le message d'erreur de chaque champ, par son nom : le premier que Zod donne pour lui.
export type FieldErrors = Partial<Record<string, string>>;

export function errorsByField(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && errors[field] === undefined) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

// Donne le focus au premier champ en erreur, dans l'ordre du formulaire : un lecteur
// d'écran lit alors le champ avec son message.
export function focusFirstInvalidField(
  form: HTMLFormElement,
  errors: FieldErrors,
): void {
  for (const element of form.elements) {
    if (
      element instanceof HTMLInputElement &&
      errors[element.name] !== undefined
    ) {
      element.focus();
      return;
    }
  }
}
