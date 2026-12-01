import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireActor } from '@/features/auth/RequireActor'
import { BookDetailPage } from '@/features/books/BookDetailPage'
import { BookSearchPage } from '@/features/books/BookSearchPage'
import { MyRequestDetailPage } from '@/features/requests/MyRequestDetailPage'
import { MyRequestsPage } from '@/features/requests/MyRequestsPage'
import { StaffRequestDetailPage } from '@/features/staff/StaffRequestDetailPage'
import { StaffRequestsPage } from '@/features/staff/StaffRequestsPage'
import { PatronLayout } from '@/layouts/PatronLayout'
import { StaffLayout } from '@/layouts/StaffLayout'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'

/**
 * 화면 주소. 이용자용은 /, 사서용은 /staff 아래에 둔다.
 * 아직 만들지 않은 화면은 자리표시 화면이 대신한다.
 */
export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <RequireActor type="PATRON" />,
    children: [
      {
        path: '/',
        element: <PatronLayout />,
        children: [
          { index: true, element: <Navigate to="/books" replace /> },
          { path: 'books', element: <BookSearchPage /> },
          { path: 'books/:bibRecordId', element: <BookDetailPage /> },
          { path: 'requests', element: <MyRequestsPage /> },
          { path: 'requests/:loanRequestId', element: <MyRequestDetailPage /> },
        ],
      },
    ],
  },
  {
    element: <RequireActor type="LIBRARIAN" />,
    children: [
      {
        path: '/staff',
        element: <StaffLayout />,
        children: [
          { index: true, element: <Navigate to="/staff/requests" replace /> },
          { path: 'requests', element: <StaffRequestsPage /> },
          { path: 'requests/:loanRequestId', element: <StaffRequestDetailPage /> },
          { path: 'items', element: <PlaceholderPage title="자료 찾기" /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
