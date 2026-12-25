import type { Query } from '@comwit/state'
import type { Booking, BookingInput, RentCalendar } from '@/lib/studio'

export type BookingState = {
  /** 오늘이 언제인지에 달려 있어 서버 HTML 에 담지 않고 브라우저에서 읽는다(.load()). */
  calendar: Query<RentCalendar | null>
  /** 방금 신청했거나 찾은 예약의 모든 주. 없으면 빈 목록 */
  shown: Booking[]
  /** 견본에서 이 브라우저로 신청한 예약 */
  recent: Query<Booking[]>
  busy: boolean
}

export type BookingActions = {
  /** 신청에 성공하면 true. 실패하면 까닭을 알리고 달력을 새로 읽는다. */
  request(input: BookingInput): Promise<boolean>
  /** 찾지 못하면 false */
  find(code: string, phone: string): Promise<boolean>
  show(series: Booking[]): void
  /** 고른 주만 취소한다. */
  cancel(weeks: Booking[]): Promise<void>
}
