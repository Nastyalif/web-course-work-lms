import { useQuery } from '@tanstack/react-query';
import { apiClient, unwrapResponse } from '../../api/client';

export function useLesson(id: string | undefined) {
  return useQuery({
    queryKey: ['lesson', id],
    queryFn: async () =>
      unwrapResponse(
        await apiClient.GET('/lessons/{id}', {
          params: { path: { id: id ?? '' } },
        }),
      ),
    enabled: Boolean(id),
    retry: false,
  });
}
