import { useQuery } from '@tanstack/react-query';
import { apiClient, unwrapResponse } from '../../api/client';
import type { components } from '../../api/schema';

export interface CourseListFilters {
  topicId?: string;
  level?: components['schemas']['CourseLevel'];
  language?: components['schemas']['CourseLanguage'];
  q?: string;
  page?: number;
  pageSize?: number;
}

export function useTopics() {
  return useQuery({
    queryKey: ['topics'],
    queryFn: async () => unwrapResponse(await apiClient.GET('/topics', {})),
  });
}

export function useCourses(filters: CourseListFilters) {
  return useQuery({
    queryKey: ['courses', filters],
    queryFn: async () =>
      unwrapResponse(
        await apiClient.GET('/courses', {
          params: { query: filters },
        }),
      ),
  });
}

export function useCourse(id: string | undefined) {
  return useQuery({
    queryKey: ['course', id],
    queryFn: async () =>
      unwrapResponse(
        await apiClient.GET('/courses/{id}', {
          params: { path: { id: id ?? '' } },
        }),
      ),
    enabled: Boolean(id),
  });
}
