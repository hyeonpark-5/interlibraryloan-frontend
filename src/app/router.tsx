import { createBrowserRouter, Navigate } from 'react-router'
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
    element: <PlaceholderPage title="계정 고르기" standalone />,
  },
  {
    path: '/',
    element: <PatronLayout />,
    children: [
      { index: true, element: <Navigate to="/books" replace /> },
      { path: 'books', element: <PlaceholderPage title="책 찾기" /> },
      { path: 'books/:bibRecordId', element: <PlaceholderPage title="책 상세" /> },
      { path: 'requests', element: <PlaceholderPage title="내 신청" /> },
      { path: 'requests/:loanRequestId', element: <PlaceholderPage title="신청 상세" /> },
    ],
  },
  {
    path: '/staff',
    element: <StaffLayout />,
    children: [
      { index: true, element: <Navigate to="/staff/requests" replace /> },
      { path: 'requests', element: <PlaceholderPage title="업무함" /> },
      { path: 'requests/:loanRequestId', element: <PlaceholderPage title="요청 상세" /> },
      { path: 'items', element: <PlaceholderPage title="자료 찾기" /> },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
