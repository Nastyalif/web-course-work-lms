import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, unwrapResponse } from '../../api/client';
import type { components } from '../../api/schema';

type CourseStatus = components['schemas']['CourseStatus'];

export function useAdminCourses() {
  return useQuery({
    queryKey: ['admin-courses'],
    queryFn: async () => unwrapResponse(await apiClient.GET('/admin/courses', {})),
  });
}

export function useAdminTeachers() {
  return useQuery({
    queryKey: ['admin-teachers'],
    queryFn: async () => unwrapResponse(await apiClient.GET('/admin/teachers', {})),
  });
}

export function useSetPublication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ courseId, status }: { courseId: string; status: CourseStatus }) =>
      unwrapResponse(
        await apiClient.PUT('/admin/courses/{id}/publication', {
          params: { path: { id: courseId } },
          body: { status },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    },
  });
}

export function useAssignTeacher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ courseId, teacherId }: { courseId: string; teacherId: string }) =>
      unwrapResponse(
        await apiClient.PUT('/admin/courses/{id}/teacher', {
          params: { path: { id: courseId } },
          body: { teacherId },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    },
  });
}

export function useAdminCohortReport(cohortId: string | undefined) {
  return useQuery({
    queryKey: ['admin-cohort-report', cohortId],
    queryFn: async () =>
      unwrapResponse(
        await apiClient.GET('/admin/cohorts/{id}/report', {
          params: { path: { id: cohortId ?? '' } },
        }),
      ),
    enabled: Boolean(cohortId),
  });
}
