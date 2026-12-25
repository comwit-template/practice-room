import { weekday as weekdayOf, type Day, type Minute } from '@/lib/booking'
import {
  bookable, openWeekdays, planSeries, quoteSeries, rentLengths, seriesStarts, WEEKS, type Changes, type RentCalendar, type Room, type SeriesBase, type StudioView,
} from '@/lib/studio'

/** 아직 고르지 않은 것은 비워 둔다. 빈칸은 usePlan 이 지금 되는 것으로 채운다. */
export type PlanInput = { room?: string | null; weekday?: number | null; start?: Minute | null; minutes?: number | null; people?: number | null; weeks?: number | null; changes?: Changes }

/** 연습하러 가장 많이 오는 저녁 일곱 시와 두 시간에서 시작한다. */
const EVENING = 19 * 60
const TWO_HOURS = 120
const near = (list: number[], wanted: number) => list.reduce((best, one) => (Math.abs(one - wanted) < Math.abs(best - wanted) ? one : best), list[0])

/**
 * 첫 화면과 예약 화면이 함께 쓰는 여덟 주. 주소나 화면에서 온 값은 지금도 되는 것만 남긴다.
 * 달력을 읽기 전에는 자리와 시각이 비어 있다.
 */
export function usePlan({ studio, rooms }: Pick<StudioView, 'studio' | 'rooms'>, calendar: RentCalendar | null, input: PlanInput) {
  const room: Room = rooms.find(({ slug }) => slug === input.room) ?? rooms[0]
  const weekdays = openWeekdays(studio, room.week)
  const lengths = rentLengths(studio, room)
  const minutes = near(lengths, input.minutes ?? TWO_HOURS)
  const people = Math.min(room.maxPeople, Math.max(1, input.people ?? 4))
  const weeks = Math.min(WEEKS, Math.max(1, input.weeks ?? WEEKS))

  const now = calendar?.now
  // 고르기 전에는 오늘부터 저녁 시각이 남아 있는 가장 가까운 요일
  const soon = now ? (weekdayOf(now.day) + (now.minute + studio.booking.lead > EVENING ? 1 : 0)) % 7 : 1
  const weekday = weekdays.includes(input.weekday ?? -1) ? input.weekday! : (Array.from({ length: 7 }, (_, index) => (soon + index) % 7).find((day) => weekdays.includes(day)) ?? 1)
  const starts = calendar ? seriesStarts(studio, calendar, { room, weekday, minutes, people, weeks }) : []
  const start = starts.length ? near(starts.map((item) => item.start), input.start ?? EVENING) : null

  const base: SeriesBase | null = start === null ? null : { room, weekday, start, minutes, people, weeks }
  const spots = calendar && base ? planSeries(studio, rooms, calendar, base, input.changes) : null
  const picked = bookable(spots ?? [])
  return { room, weekdays, weekday, lengths, minutes, people, weeks, starts, start, base, spots, picked, price: quoteSeries(picked, minutes, studio.series.discounts) }
}
export type Plan = ReturnType<typeof usePlan>

/** 첫 화면에서 고른 것을 예약 화면으로 가져가는 주소 */
export const planHref = ({ room, weekday, start, minutes }: Plan, week?: Day): string => {
  const query = new URLSearchParams({ room: room.slug, weekday: String(weekday), len: String(minutes) })
  if (start !== null) query.set('at', String(start))
  if (week) query.set('week', week)
  return `/reserve?${query}`
}
