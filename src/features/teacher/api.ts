import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, unwrapResponse } from '../../api/client';
import type { components } from '../../api/schema';

type CreateCourseRequest = components['schemas']['CreateCourseRequest'];
type UpdateCourseRequest = components['schemas']['UpdateCourseRequest'];
type CreateLessonRequest = components['schemas']['CreateLessonRequest'];
type UpdateLessonRequest = components['schemas']['UpdateLessonRequest'];
type CreateMaterialRequest = components['schemas']['CreateMaterialRequest'];
type CreateCohortRequest = components['schemas']['CreateCohortRequest'];
type GradeRequest = components['schemas']['GradeRequest'];

export function useTeacherCourses() {
  return useQuery({
    queryKey: ['teacher-courses'],
    queryFn: async () => unwrapResponse(await apiClient.GET('/teacher/courses', {})),
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateCourseRequest) =>
      unwrapResponse(await apiClient.POST('/courses', { body: input })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    },
  });
}

export function useUpdateCourse(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateCourseRequest) =>
      unwrapResponse(
        await apiClient.PATCH('/courses/{id}', {
          params: { path: { id: courseId } },
          body: input,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    },
  });
}

export function useCreateLesson(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateLessonRequest) =>
      unwrapResponse(
        await apiClient.POST('/courses/{id}/lessons', {
          params: { path: { id: courseId } },
          body: input,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    },
  });
}

export function useUpdateLesson(lessonId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateLessonRequest) =>
      unwrapResponse(
        await apiClient.PATCH('/lessons/{id}', {
          params: { path: { id: lessonId } },
          body: input,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    },
  });
}

export function useCreateMaterial(lessonId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateMaterialRequest) =>
      unwrapResponse(
        await apiClient.POST('/lessons/{id}/materials', {
          params: { path: { id: lessonId } },
          body: input,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    },
  });
}

export function useCreateCohort(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateCohortRequest) =>
      unwrapResponse(
        await apiClient.POST('/courses/{id}/cohorts', {
          params: { path: { id: courseId } },
          body: input,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    },
  });
}

export function useCohortStudents(cohortId: string | undefined) {
  return useQuery({
    queryKey: ['cohort-students', cohortId],
    queryFn: async () =>
      unwrapResponse(
        await apiClient.GET('/teacher/cohorts/{id}/students', {
          params: { path: { id: cohortId ?? '' } },
        }),
      ),
    enabled: Boolean(cohortId),
  });
}

export function useCohortSubmissions(cohortId: string | undefined) {
  return useQuery({
    queryKey: ['cohort-submissions', cohortId],
    queryFn: async () =>
      unwrapResponse(
        await apiClient.GET('/teacher/cohorts/{id}/submissions', {
          params: { path: { id: cohortId ?? '' } },
        }),
      ),
    enabled: Boolean(cohortId),
  });
}

export function useGradeSubmission(cohortId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ submissionId, grade }: { submissionId: string; grade: GradeRequest }) =>
      unwrapResponse(
        await apiClient.PUT('/submissions/{id}/grade', {
          params: { path: { id: submissionId } },
          body: grade,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cohort-submissions', cohortId] });
    },
  });
}
