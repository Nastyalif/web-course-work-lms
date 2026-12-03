import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminCoursesPage } from './AdminCoursesPage';

const setPublicationMutate = vi.fn();

vi.mock('../features/admin/api', () => ({
  useAdminCourses: () => ({
    data: {
      items: [
        {
          id: 'course-1',
          title: 'Основи JavaScript',
          status: 'DRAFT',
          teacher: { id: 'teacher-1', fullName: 'Марія Коваль', email: 'maria@example.test' },
          cohorts: [],
        },
      ],
      page: 1,
      pageSize: 12,
      total: 1,
      totalPages: 1,
    },
    isLoading: false,
    isError: false,
    error: undefined,
    refetch: vi.fn(),
  }),
  useAdminTeachers: () => ({ data: [] }),
  useSetPublication: () => ({ mutate: setPublicationMutate, isPending: false }),
  useAssignTeacher: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('AdminCoursesPage', () => {
  it('shows a publish button for a draft course', () => {
    render(
      <MemoryRouter>
        <AdminCoursesPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Основи JavaScript')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Опублікувати' })).toBeTruthy();
  });

  it('calls the publication mutation when the button is clicked', () => {
    render(
      <MemoryRouter>
        <AdminCoursesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Опублікувати' }));

    expect(setPublicationMutate).toHaveBeenCalledWith(
      { courseId: 'course-1', status: 'PUBLISHED' },
      expect.anything(),
    );
  });
});
