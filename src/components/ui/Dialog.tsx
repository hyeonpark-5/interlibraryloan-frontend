import { useEffect, useId, useRef } from 'react'

interface DialogProps {
  title: string
  onClose: () => void
  /** Esc와 바깥 누르기로 닫을 수 있는가. 처리 중에는 false로 둔다 */
  dismissible?: boolean
  children: React.ReactNode
  /** 아래쪽 버튼 줄 */
  footer?: React.ReactNode
}

/**
 * 화면 위에 뜨는 대화상자. 브라우저의 dialog 요소를 써서 포커스 가두기와 Esc 닫기를 맡긴다.
 * 열려 있을 때만 그린다. 닫으려면 부모가 이 부품을 그리지 않으면 된다.
 */
export function Dialog({ title, onClose, dismissible = true, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (dismissible) {
          onClose()
        }
      }}
      onClick={(event) => {
        // 대화상자 바깥(배경)을 누른 경우에만 닫는다
        if (dismissible && event.target === ref.current) {
          onClose()
        }
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-stone-900/40"
    >
      <div className="p-5 break-keep">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div className="mt-3">{children}</div>
      </div>
      {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
    </dialog>
  )
}
