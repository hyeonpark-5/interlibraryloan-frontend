import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireActor } from '@/features/auth/RequireActor'
import { BookDetailPage } from '@/features/books/BookDetailPage'
import { BookSearchPage } from '@/features/books/BookSearchPage'
import { MyRequestDetailPage } from '@/features/requests/MyRequestDetailPage'
import { MyRequestsPage } from '@/features/requests/MyRequestsPage'
import { StaffItemsPage } from '@/features/staff/StaffItemsPage'
import { StaffRequestDetailPage } from '@/features/staff/StaffRequestDetailPage'
import { StaffRequestsPage } from '@/features/staff/StaffRequestsPage'
import { PatronLayout } from '@/layouts/PatronLayout'
import { StaffLayout } from '@/layouts/StaffLayout'
import { NotFoundPage } from '@/pages/NotFoundPage'

/**
 * 화면 주소. 이용자용은 /, 사서용은 /staff 아래에 둔다.
 * 계정 유형이 맞지 않으면 RequireActor가 그 유형의 첫 화면으로 보낸다.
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
          { path: 'items', element: <StaffItemsPage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
