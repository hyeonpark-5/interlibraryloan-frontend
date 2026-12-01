/** 값이 있는 것만 골라 가운뎃점으로 잇는다. 예) 저자 · 출판사 · 2020 */
export function joinText(parts: (string | number | null | undefined)[], separator = ' · '): string {
  return parts.filter((part) => part !== null && part !== undefined && part !== '').join(separator)
}

/** 권차와 권 제목을 붙인 책 제목. 예) 토지 3 : 제1부 */
export function bookTitle(book: { title: string; volume?: string | null; volumeTitle?: string | null }): string {
  let title = book.title
  if (book.volume) {
    title += ` ${book.volume}`
  }
  if (book.volumeTitle) {
    title += ` : ${book.volumeTitle}`
  }
  return title
}
