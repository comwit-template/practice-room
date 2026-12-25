import type { Query } from '@comwit/state'
import type { Day } from '@/lib/booking'
import type { AdminCalendar, BlockInput } from '@/services/admin/api/calendar'

export type { AdminCalendar, AdminSheet } from '@/services/admin/api/calendar'
export type CalendarArg = { from: Day; to: Day }

export type AdminCalendarState = {
  sheets: Query<AdminCalendar | null, CalendarArg>
  busy: boolean
}
/** 성공하면 true. 실패하면 까닭을 알리고 false. */
export type AdminCalendarActions = {
  block(input: BlockInput): Promise<boolean>
  unblock(ids: string[]): Promise<boolean>
}
