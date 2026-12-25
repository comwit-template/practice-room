import type { Booking, BookingInput, RentCalendar } from '@/lib/studio'

export interface BookingAPI {
  /** 예약을 받는 기간의 방마다의 하루. 찬 시간만 주고 누가 예약했는지는 주지 않는다. */
  calendar: () => Promise<RentCalendar>
  /** 고른 주를 한 번에 신청한다. 한 주라도 찼으면 아무것도 저장하지 않는다. 연습실이 확정하기 전까지는 '신청' 이다. */
  create: (input: BookingInput) => Promise<Booking[]>
  /** 예약번호와 전화번호가 모두 맞을 때만 그 신청의 모든 주를 날짜순으로 준다. 없으면 빈 목록 */
  find: (code: string, phone: string) => Promise<Booking[]>
  /** 고른 주만 취소한다. 아직 시작하지 않은 주만 되고, 남은 주의 값은 그대로다. */
  cancel: (code: string, phone: string, ids: string[]) => Promise<Booking[]>
}
