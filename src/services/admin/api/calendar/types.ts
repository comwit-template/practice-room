import type { Day, DaySheet, Minute, Now } from '@/lib/booking'
import type { BookingStatus } from '@/lib/studio'

export type AdminSheet = DaySheet & {
  /** 막은 시간. id 로 다시 연다. */
  blocks: { id: string; from: Minute; to: Minute; reason: string }[]
  /** 예약된 시간. from·to 는 준비와 정리까지, start·end 는 손님이 쓰는 시간이다. */
  rents: { id: string; from: Minute; to: Minute; start: Minute; end: Minute; name: string; status: BookingStatus; people: number }[]
}
export type AdminCalendar = {
  now: Now
  /** 연습실이 가장 일찍 여는 시각과 가장 늦게 닫는 시각 */
  from: Minute
  to: Minute
  rooms: { id: string; name: string; active: boolean; days: AdminSheet[] }[]
}
export type BlockInput = { roomId: string; days: Day[]; from: Minute; to: Minute; reason: string }

export interface AdminCalendarAPI {
  /** from 부터 to 앞까지 모든 방의 하루하루 */
  find: (from: Day, to: Day) => Promise<AdminCalendar>
  /** 고른 날마다 같은 시간을 막는다. 예약이 하나라도 겹치면 아무 날도 막지 않는다. */
  block: (input: BlockInput) => Promise<void>
  unblock: (ids: string[]) => Promise<void>
}
