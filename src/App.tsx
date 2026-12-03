import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute/ProtectedRoute';
import { Layout } from './components/Layout/Layout';
import { AdminCohortReportPage } from './pages/AdminCohortReportPage';
import { AdminCoursesPage } from './pages/AdminCoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { CoursesPage } from './pages/CoursesPage';
import { HomePage } from './pages/HomePage';
import { LessonPage } from './pages/LessonPage';
import { LoginPage } from './pages/LoginPage';
import { MyLearningEnrollmentPage } from './pages/MyLearningEnrollmentPage';
import { MyLearningPage } from './pages/MyLearningPage';
import { MySubmissionsPage } from './pages/MySubmissionsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { TeacherCohortPage } from './pages/TeacherCohortPage';
import { TeacherCourseDetailPage } from './pages/TeacherCourseDetailPage';
import { TeacherCoursesPage } from './pages/TeacherCoursesPage';

const queryClient = new QueryClient();

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'courses/:id', element: <CourseDetailPage /> },
      { path: 'lessons/:id', element: <LessonPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      {
        path: 'my/learning',
        element: (
          <ProtectedRoute roles={['STUDENT']}>
            <MyLearningPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'my/learning/:enrollmentId',
        element: (
          <ProtectedRoute roles={['STUDENT']}>
            <MyLearningEnrollmentPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'my/submissions',
        element: (
          <ProtectedRoute roles={['STUDENT']}>
            <MySubmissionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teacher/courses',
        element: (
          <ProtectedRoute roles={['TEACHER']}>
            <TeacherCoursesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teacher/courses/:id',
        element: (
          <ProtectedRoute roles={['TEACHER']}>
            <TeacherCourseDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'teacher/cohorts/:id',
        element: (
          <ProtectedRoute roles={['TEACHER']}>
            <TeacherCohortPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/courses',
        element: (
          <ProtectedRoute roles={['ADMIN']}>
            <AdminCoursesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/cohorts/:id/report',
        element: (
          <ProtectedRoute roles={['ADMIN']}>
            <AdminCohortReportPage />
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
