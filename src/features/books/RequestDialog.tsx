import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useMe } from '@/features/auth/useMe'
import { patronRequestKeys, requestLoan } from '@/features/requests/api'
import { isApiError } from '@/lib/api/client'
import type { BookDetail, Holding } from '@/lib/api/types'
import { bookTitle, joinText } from '@/lib/format'
import { bookKeys } from './api'

interface RequestDialogProps {
  book: BookDetail
  holding: Holding
  onClose: () => void
}

/**
 * 신청 확인 대화상자. 확인을 받고 신청한 뒤, 같은 자리에서 결과를 알려준다.
 * 신청이 되든 차단되든 책의 신청 가능 여부가 달라지므로 책 상세를 다시 읽게 한다.
 */
export function RequestDialog({ book, holding, onClose }: RequestDialogProps) {
  const queryClient = useQueryClient()
  const me = useMe()
  const pickupLibraryName = me.data?.library.name ?? '내 도서관'

  const request = useMutation({
    mutationFn: () => requestLoan(holding.itemId),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: bookKeys.all })
      void queryClient.invalidateQueries({ queryKey: patronRequestKeys.all })
    },
  })

  if (request.isSuccess) {
    return (
      <Dialog
        title="신청했습니다"
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              닫기
            </Button>
            <Link
              to={`/requests/${request.data.loanRequestId}`}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary-700 px-4 text-sm font-medium text-white transition-colors hover:bg-primary-800"
            >
              신청 내용 보기
            </Link>
          </>
        }
      >
        <p className="text-sm text-ink-soft">
          책이 도착하면 <span className="font-medium text-ink">{pickupLibraryName}</span>에서 찾아가세요. 보내기 전까지는
          취소할 수 있습니다.
        </p>
        <p className="mt-3 rounded-lg bg-primary-50 px-3 py-2 text-sm text-primary-800">
          요청 번호 <span className="font-medium">{request.data.requestNo}</span>
        </p>
      </Dialog>
    )
  }

  if (request.isError) {
    const error = request.error
    const reasons = isApiError(error) ? error.reasons : []
    return (
      <Dialog
        title="신청하지 못했습니다"
        onClose={onClose}
        footer={<Button onClick={onClose}>닫기</Button>}
      >
        {reasons.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {reasons.map((reason) => (
              <li key={reason.code}>{reason.message}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">{error.message}</p>
        )}
      </Dialog>
    )
  }

  return (
    <Dialog
      title="상호대차 신청"
      onClose={onClose}
      dismissible={!request.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={request.isPending}>
            취소
          </Button>
          <Button onClick={() => request.mutate()} disabled={request.isPending}>
            {request.isPending ? '신청하는 중…' : '신청하기'}
          </Button>
        </>
      }
    >
      <p className="font-medium break-keep">{bookTitle(book)}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-ink-soft">보내는 도서관</dt>
        <dd>{holding.libraryName}</dd>
        <dt className="text-ink-soft">받는 도서관</dt>
        <dd>{pickupLibraryName}</dd>
        {(holding.callNumber || holding.shelfLocation) && (
          <>
            <dt className="text-ink-soft">청구기호</dt>
            <dd>{joinText([holding.callNumber, holding.shelfLocation])}</dd>
          </>
        )}
      </dl>
      {holding.accessoryNote && (
        <p className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">
          부록({holding.accessoryNote})이 함께 옵니다. 반납할 때 부록도 같이 가져와야 합니다.
        </p>
      )}
      <p className="mt-3 text-sm text-ink-soft">책이 도착하면 받는 도서관에서 찾아갑니다. 보내기 전까지는 취소할 수 있습니다.</p>
    </Dialog>
  )
}
