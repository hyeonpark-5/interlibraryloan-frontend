/**
 * 백엔드 API의 요청·응답 타입. 백엔드의 DTO와 enum을 그대로 옮긴 것이다.
 * 백엔드가 바뀌면 이 파일을 같이 고친다.
 *
 * 날짜 표기: Instant는 ISO 시각 문자열(2026-12-01T01:12:00Z), LocalDate는 날짜 문자열(2026-12-10)로 온다.
 */

// ---------------------------------------------------------------------------
// 공통
// ---------------------------------------------------------------------------

export interface PageResponse<T> {
  items: T[]
  /** 지금 쪽 번호. 0부터 센다 */
  page: number
  size: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}

export type ErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHENTICATED'
  | 'ACCESS_DENIED'
  | 'INTERNAL_ERROR'
  | 'LOAN_REQUEST_NOT_FOUND'
  | 'BOOK_NOT_FOUND'
  | 'ITEM_NOT_FOUND'
  | 'PATRON_NOT_FOUND'
  | 'LOAN_REQUEST_BLOCKED'
  | 'LOAN_REQUEST_INVALID_STATE'
  | 'LOAN_REQUEST_NOT_PERMITTED'
  | 'CANCEL_REASON_NOT_ALLOWED'
  | 'INVALID_RECEIVER'
  | 'PICKUP_DEADLINE_NOT_PASSED'
  | 'ACCESSORY_NOT_CONFIRMED'

export interface FieldError {
  field: string
  message: string
}

/** 신청할 수 없는 이유. code로 분기하고 message는 그대로 보여준다 */
export interface BlockReason {
  code: RequestBlockReasonCode
  message: string
}

export type RequestBlockReasonCode =
  | 'PATRON_WITHDRAWN'
  | 'PATRON_SUSPENDED'
  | 'OVERDUE_AT_LENDING_LIBRARY'
  | 'ACTIVE_LIMIT_REACHED'
  | 'SAME_BIB_IN_PROGRESS'
  | 'SAME_LIBRARY'
  | 'BORROWING_LIBRARY_NOT_PARTICIPATING'
  | 'LENDING_LIBRARY_NOT_PARTICIPATING'
  | 'ITEM_NOT_AVAILABLE'
  | 'ITEM_NOT_LENDABLE'
  | 'ITEM_MATERIAL_TYPE_NOT_ALLOWED'
  | 'ITEM_NEW_BOOK_RESTRICTED'

// ---------------------------------------------------------------------------
// 내 정보
// ---------------------------------------------------------------------------

/** 화면을 이용자용과 사서용으로 가르는 기준. 도서관 관리자도 LIBRARIAN이다 */
export type ActorType = 'PATRON' | 'LIBRARIAN' | 'SYSTEM'

export type UserRole = 'PATRON' | 'LIBRARIAN' | 'LIBRARY_MANAGER'

export interface LibraryInfo {
  libraryId: number
  code: string
  name: string
}

export interface MyInfo {
  userId: number
  loginId: string
  type: Exclude<ActorType, 'SYSTEM'>
  role: UserRole
  name: string
  /** 이용자는 소속 도서관, 사서는 근무 도서관 */
  library: LibraryInfo
  /** 이용자일 때만 있다 */
  patronId: number | null
}

// ---------------------------------------------------------------------------
// 상태와 행동
// ---------------------------------------------------------------------------

export type LoanRequestStatus =
  | 'REQUESTED'
  | 'UNFULFILLABLE'
  | 'SHIPPED'
  | 'ARRIVED'
  | 'ON_LOAN'
  | 'UNCLAIMED'
  | 'RETURNED'
  | 'RETURN_SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'LOST'

export type LoanRequestAction =
  | 'REQUEST'
  | 'SHIP'
  | 'MARK_UNFULFILLABLE'
  | 'RESUME'
  | 'CANCEL'
  | 'ARRIVE'
  | 'CHECK_OUT'
  | 'EXPIRE_PICKUP'
  | 'CHECK_IN'
  | 'REPORT_LOST'
  | 'RETURN_SHIP'
  | 'COMPLETE'

/** 이용자에게 보여주는 진행 단계 */
export type PatronStageCode =
  | 'PREPARING_SHIPMENT'
  | 'CANCEL_REQUIRED'
  | 'IN_TRANSIT'
  | 'READY_FOR_PICKUP'
  | 'ON_LOAN'
  | 'RETURNED'
  | 'CANCELLED'
  | 'NOT_SUPPLIED'
  | 'PICKUP_EXPIRED'
  | 'LOST'

export interface StageView {
  code: PatronStageCode
  /** 그대로 보여줄 수 있는 문구 */
  label: string
}

/** 보는 사서가 이 요청에서 어느 쪽인지 */
export type ActorRelation =
  | 'REQUESTER'
  | 'FAMILY'
  | 'BORROWING_LIBRARIAN'
  | 'LENDING_LIBRARIAN'
  | 'RETURN_LIBRARIAN'
  | 'OTHER_LIBRARIAN'
  | 'SYSTEM'
  | 'NONE'

export type ItemStatus =
  | 'AVAILABLE'
  | 'ON_LOAN'
  | 'RESERVED'
  | 'LENT_OUT'
  | 'MISSING'
  | 'DAMAGED'
  | 'IN_REPAIR'
  | 'LOST'
  | 'WITHDRAWN'

export type CancelReasonCode = 'PATRON_CANCEL' | 'NOT_ON_SHELF' | 'DAMAGED' | 'NON_CIRCULATING' | 'OTHER'

/** 제공관 사서가 고르는 사유. 발송 불가 확인과 제공관의 취소에 쓴다 */
export type LenderReasonCode = Exclude<CancelReasonCode, 'PATRON_CANCEL'>

export type InspectionResult = 'NORMAL' | 'DAMAGED'

export type ShipmentDirection = 'OUTBOUND' | 'RETURN'

export type PatronRequestScope = 'ALL' | 'ACTIVE' | 'PAST'

export type StaffRequestSide = 'LENDING' | 'BORROWING' | 'RETURNED_HERE'

// ---------------------------------------------------------------------------
// 이용자: 책 찾기
// ---------------------------------------------------------------------------

export interface BookSummary {
  bibRecordId: number
  title: string
  volume: string | null
  volumeTitle: string | null
  author: string | null
  publisher: string | null
  publishedYear: number | null
  /** 이 책을 가진 도서관 수 */
  holdingLibraryCount: number
  /** 자료 쪽 조건만 본 값. 내가 실제로 신청할 수 있는지는 상세에서 확인한다 */
  requestableItemCount: number
}

export interface Holding {
  /** 신청할 때 넣는 자료 id */
  itemId: number
  libraryId: number
  libraryName: string
  callNumber: string | null
  shelfLocation: string | null
  /** 부록 설명. 부록이 없으면 null */
  accessoryNote: string | null
  requestable: boolean
  /** 신청할 수 없는 이유. 신청할 수 있으면 비어 있다 */
  blockReasons: BlockReason[]
}

export interface BookDetail {
  bibRecordId: number
  isbn13: string | null
  title: string
  volume: string | null
  volumeTitle: string | null
  author: string | null
  publisher: string | null
  publishedYear: number | null
  kdc: string | null
  /** 신청할 수 있는 것이 먼저 나온다 */
  holdings: Holding[]
}

// ---------------------------------------------------------------------------
// 이용자: 상호대차
// ---------------------------------------------------------------------------

export interface RequestLoanBody {
  itemId: number
}

export interface RequestLoanResponse {
  loanRequestId: number
  /** 예) LR-20261129-000001 */
  requestNo: string
}

export interface PatronLoanRequestSummary {
  loanRequestId: number
  requestNo: string
  stage: StageView
  title: string
  author: string | null
  lendingLibraryName: string
  requestedAt: string
  /** 수령 기한. 수령 대기일 때만 있다 */
  pickupDueDate: string | null
  /** 반납예정일. 대출 중일 때만 있다 */
  dueDate: string | null
}

export interface PatronLoanRequestDetail {
  loanRequestId: number
  requestNo: string
  stage: StageView
  book: {
    title: string
    volume: string | null
    author: string | null
    publisher: string | null
    publishedYear: number | null
  }
  lendingLibraryName: string
  /** 책을 찾아갈 도서관. 이용자의 소속 도서관이다 */
  pickupLibraryName: string
  requestedAt: string
  pickupDueDate: string | null
  dueDate: string | null
  /** 취소됐거나 취소가 필요할 때만 있는 안내 문구 */
  notice: string | null
  cancellable: boolean
}

// ---------------------------------------------------------------------------
// 사서: 조회
// ---------------------------------------------------------------------------

export interface StaffLoanRequestSummary {
  loanRequestId: number
  requestNo: string
  status: LoanRequestStatus
  title: string
  barcode: string
  callNumber: string | null
  /** 요청관 사서가 아니면 가운데를 가린 이름 */
  patronName: string
  lendingLibraryName: string
  borrowingLibraryName: string
  requestedAt: string
  /** 수령 기한. 도착한 뒤에 있다 */
  pickupDueDate: string | null
}

export interface StaffLoanRequestDetail {
  loanRequestId: number
  requestNo: string
  status: LoanRequestStatus
  relation: ActorRelation
  /** 지금 이 사서가 할 수 있는 행동. 화면의 버튼 목록이다 */
  availableActions: LoanRequestAction[]
  patron: {
    /** 대출 처리의 receiverPatronId에 넣는 값. 요청관 사서가 아니면 null */
    patronId: number | null
    name: string
    cardNumber: string | null
    masked: boolean
  }
  book: {
    title: string
    volume: string | null
    author: string | null
    publisher: string | null
    publishedYear: number | null
    isbn13: string | null
  }
  item: {
    itemId: number
    barcode: string
    callNumber: string | null
    shelfLocation: string | null
    accessoryNote: string | null
    status: ItemStatus
  }
  lendingLibrary: LibraryInfo
  borrowingLibrary: LibraryInfo
  requestedAt: string
  pickupDueDate: string | null
  /** 대출 기록. 대출하기 전에는 없다 */
  loan: {
    checkedOutAt: string
    dueDate: string
    returnedAt: string | null
    returnedLibraryName: string | null
  } | null
  shipments: {
    direction: ShipmentDirection
    fromLibraryName: string
    toLibraryName: string
    trackingNo: string | null
    conditionNote: string | null
    shippedAt: string
    /** 아직 가는 중이면 null */
    receivedAt: string | null
  }[]
  /** 발송 불가 확인이나 취소의 사유 */
  cancellation: {
    reasonCode: CancelReasonCode
    reasonName: string
    /** 도서관 간 메모. 사서에게만 보인다 */
    memo: string | null
    recordedAt: string
  } | null
  /** 상태 이력. 일어난 순서대로 */
  history: {
    action: LoanRequestAction
    /** 신청 행에는 없다 */
    fromStatus: LoanRequestStatus | null
    toStatus: LoanRequestStatus
    actorType: ActorType
    note: string | null
    occurredAt: string
  }[]
}

export interface StaffItemSummary {
  itemId: number
  barcode: string
  libraryId: number
  libraryName: string
  title: string
  volume: string | null
  author: string | null
  callNumber: string | null
  shelfLocation: string | null
  accessoryNote: string | null
  status: ItemStatus
  /** 진행 중인 상호대차 요청. 없으면 null */
  activeRequest: {
    loanRequestId: number
    requestNo: string
    status: LoanRequestStatus
  } | null
}

// ---------------------------------------------------------------------------
// 사서: 행동 입력
// ---------------------------------------------------------------------------

/** 발송, 회송. 둘 다 없어도 된다 */
export interface ShipmentBody {
  trackingNo?: string
  conditionNote?: string
}

export interface MarkUnfulfillableBody {
  reason: LenderReasonCode
  /** 기타 사유면 꼭 있어야 한다 */
  memo?: string
}

/** 발송 불가 확인 뒤의 취소는 본문 없이 보낸다 */
export interface StaffCancelBody {
  reason?: CancelReasonCode
  memo?: string
}

export interface CheckOutBody {
  receiverPatronId: number
}

export interface CheckInBody {
  /** 부록이 딸린 책이면 true여야 받을 수 있다 */
  accessoryConfirmed?: boolean
  /** 제공관에서 받을 때만 쓰고, 그때는 꼭 있어야 한다 */
  inspection?: InspectionResult
}

export interface ReportLostBody {
  note?: string
}

export interface CompleteBody {
  inspection: InspectionResult
}
