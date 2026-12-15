import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import { ApiError, PRECONDITION_FAILED } from '@/lib/api';
import { projectQueryKey, type VersionedProject } from './project';

// Une écriture sur le projet : elle reçoit le projet tel qu'il est au moment de partir (sa
// dernière version, la place actuelle de ses titres) et ce qu'il faut écrire (un titre à
// ajouter, un titre à supprimer…), puis rend le projet à jour avec sa nouvelle version.
type ProjectWrite<Variables> = (
  current: VersionedProject,
  variables: Variables,
) => Promise<VersionedProject>;

// Toute écriture sur un projet passe par ici. Celles d'un même projet partent une par une,
// dans l'ordre (scope) : chacune lit le projet du cache au moment de partir, et sa réponse
// le remplace, sans relecture. Sur une version dépassée (412), l'écran relit le projet.
export function useProjectWrite<Variables>(
  projectId: number,
  write: ProjectWrite<Variables>,
): UseMutationResult<VersionedProject, Error, Variables> {
  const queryClient = useQueryClient();
  const queryKey = projectQueryKey(projectId);

  return useMutation({
    scope: { id: `project-${projectId}` },
    mutationFn: (variables: Variables) => {
      const current = queryClient.getQueryData<VersionedProject>(queryKey);
      if (current === undefined) {
        throw new Error('Le projet n’est pas encore lu');
      }
      return write(current, variables);
    },
    onSuccess: (result) => {
      queryClient.setQueryData(queryKey, result);
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === PRECONDITION_FAILED) {
        await queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
