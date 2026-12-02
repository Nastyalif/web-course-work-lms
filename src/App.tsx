import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { restoreSession } from './api/client';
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
      { path: 'my/learning', element: <MyLearningPage /> },
      { path: 'my/learning/:enrollmentId', element: <MyLearningEnrollmentPage /> },
      { path: 'my/submissions', element: <MySubmissionsPage /> },
      { path: 'teacher/courses', element: <TeacherCoursesPage /> },
      { path: 'teacher/courses/:id', element: <TeacherCourseDetailPage /> },
      { path: 'teacher/cohorts/:id', element: <TeacherCohortPage /> },
      { path: 'admin/courses', element: <AdminCoursesPage /> },
      { path: 'admin/cohorts/:id/report', element: <AdminCohortReportPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

function App() {
  const [isSessionRestored, setIsSessionRestored] = useState(false);

  useEffect(() => {
    restoreSession().finally(() => setIsSessionRestored(true));
  }, []);

  if (!isSessionRestored) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

export default App;
