import { useTranslations } from 'next-intl';
import * as z from 'zod';
import { parseDuration } from '@/lib/duration';
import { errorsByField, type FieldErrors } from '@/lib/form';
import type { NewTrack } from '../../project';

// La longueur maximale d'un titre et d'un artiste dans l'API (AddTrackDto), celle de la base.
const TEXT_MAX_LENGTH = 150;

export type TrackValidation =
  { success: true; track: NewTrack } | { success: false; errors: FieldErrors };

// Les règles de saisie d'un titre, partagées par l'ajout et la modification : celles de
// l'API, vérifiées tout de suite, avec les messages de la page. La durée « 4:23 » devient
// 263 secondes ; une durée illisible ou nulle est refusée.
export function useTrackValidation(): (
  entries: Record<string, FormDataEntryValue>,
) => TrackValidation {
  const t = useTranslations('Tracklist');
  const schema = z.object({
    title: z
      .string()
      .trim()
      .min(1, t('errors.titleRequired'))
      .max(TEXT_MAX_LENGTH, t('errors.tooLong')),
    artist: z
      .string()
      .trim()
      .min(1, t('errors.artistRequired'))
      .max(TEXT_MAX_LENGTH, t('errors.tooLong')),
    duration: z.string().transform((text, context) => {
      const seconds = parseDuration(text);
      if (seconds === null) {
        context.addIssue(t('errors.durationInvalid'));
        return z.NEVER;
      }
      if (seconds === 0) {
        context.addIssue(t('errors.durationZero'));
        return z.NEVER;
      }
      return seconds;
    }),
  });

  return (entries) => {
    const result = schema.safeParse(entries);
    if (!result.success) {
      return { success: false, errors: errorsByField(result.error) };
    }
    const { title, artist, duration } = result.data;
    return {
      success: true,
      track: { title, artist, durationSeconds: duration },
    };
  };
}
