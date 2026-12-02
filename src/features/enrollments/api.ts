import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, unwrapResponse } from '../../api/client';

export function useEnrollInCohort() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cohortId: string) =>
      unwrapResponse(
        await apiClient.POST('/cohorts/{id}/enrollments', {
          params: {
            path: { id: cohortId },
            header: { 'Idempotency-Key': crypto.randomUUID() },
          },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
    },
  });
}
