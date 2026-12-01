import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/lib/api/client'

const MAX_RETRIES = 2

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // 4xx는 다시 불러도 같은 답이므로 서버 오류와 연결 실패만 다시 시도한다
      retry: (failureCount, error) => {
        if (isApiError(error) && error.status >= 400 && error.status < 500) {
          return false
        }
        return failureCount < MAX_RETRIES
      },
    },
    mutations: {
      retry: false,
    },
  },
})
