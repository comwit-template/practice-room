import type { Booking, BookingStatus } from '@/lib/studio'
import type { PageRequest, Pageable } from '@/server/repository/types'

/** 한 번에 함께 신청한 주 */
export type SeriesWeek = Pick<Booking, 'id' | 'day' | 'start' | 'minutes' | 'roomName' | 'status'>
/** 예약 한 주. 주인만 보는 메모와, 함께 신청한 주를 날짜순으로 붙인다. */
export type AdminBooking = Booking & { note: string; series: SeriesWeek[] }
export type BookingFilter = { status: BookingStatus | null; search: string }

export interface AdminBookingAPI {
  findAll: (filter: BookingFilter, pageable: PageRequest) => Promise<Pageable<AdminBooking>>
  find: (id: string) => Promise<AdminBooking | null>
  counts: () => Promise<Record<BookingStatus, number>>
  /** from 은 화면에서 보던 상태. 그 사이 바뀌었으면 거절한다. */
  setStatus: (id: string, from: BookingStatus, to: BookingStatus) => Promise<void>
  /** 함께 신청한 주 가운데 아직 신청인 것을 모두 확정한다. */
  confirmAll: (code: string) => Promise<void>
  setNote: (id: string, note: string) => Promise<void>
  /** 취소했거나 이용을 마친 예약의 개인정보를 완전히 지운다. */
  remove: (id: string) => Promise<void>
}
