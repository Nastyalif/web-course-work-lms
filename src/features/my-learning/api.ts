import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, unwrapResponse } from '../../api/client';

export function useMyEnrollments() {
  return useQuery({
    queryKey: ['my-enrollments'],
    queryFn: async () => unwrapResponse(await apiClient.GET('/me/enrollments', {})),
  });
}

export function useEnrollmentProgress(enrollmentId: string | undefined) {
  return useQuery({
    queryKey: ['enrollment-progress', enrollmentId],
    queryFn: async () =>
      unwrapResponse(
        await apiClient.GET('/enrollments/{id}/progress', {
          params: { path: { id: enrollmentId ?? '' } },
        }),
      ),
    enabled: Boolean(enrollmentId),
  });
}

function useInvalidateProgress(enrollmentId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['enrollment-progress', enrollmentId] });
    void queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
  };
}

export function useMarkLessonComplete(enrollmentId: string) {
  const invalidate = useInvalidateProgress(enrollmentId);
  return useMutation({
    mutationFn: async (lessonId: string) =>
      unwrapResponse(
        await apiClient.PUT('/enrollments/{id}/lessons/{lessonId}/completion', {
          params: { path: { id: enrollmentId, lessonId } },
        }),
      ),
    onSuccess: invalidate,
  });
}

export function useUnmarkLessonComplete(enrollmentId: string) {
  const invalidate = useInvalidateProgress(enrollmentId);
  return useMutation({
    mutationFn: async (lessonId: string) =>
      unwrapResponse(
        await apiClient.DELETE('/enrollments/{id}/lessons/{lessonId}/completion', {
          params: { path: { id: enrollmentId, lessonId } },
        }),
      ),
    onSuccess: invalidate,
  });
}

export function useUploadSubmission(enrollmentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ lessonId, file }: { lessonId: string; file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      return unwrapResponse(
        await apiClient.POST('/enrollments/{id}/lessons/{lessonId}/submissions', {
          params: { path: { id: enrollmentId, lessonId } },
          body: formData as unknown as { file: string },
          bodySerializer: (body) => body as unknown as BodyInit,
        }),
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-submissions'] });
    },
  });
}

export function useMySubmissions() {
  return useQuery({
    queryKey: ['my-submissions'],
    queryFn: async () => unwrapResponse(await apiClient.GET('/me/submissions', {})),
  });
}
