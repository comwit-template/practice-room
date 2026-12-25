import { WEEKDAYS, type Minute, type Rate } from '@/lib/booking'
import { hourPrice } from './price'
import type { RoomInput, Studio } from './types'

/** 고를 수 있는 이용 시간. 최소에서 단위만큼 늘린다. */
export function rentLengths(studio: Studio, room: Pick<RoomInput, 'minMinutes' | 'maxMinutes'>): number[] {
  const count = Math.floor((room.maxMinutes - room.minMinutes) / studio.booking.unit) + 1
  return Array.from({ length: Math.max(1, count) }, (_, index) => room.minMinutes + index * studio.booking.unit)
}

/** 월 · 화 · 금 처럼 여는 요일. 이레 모두 열면 매일. 연습실이 쉬는 요일은 뺀다. */
export function workDays(studio: Studio, week: RoomInput['week']): string {
  const days = openWeekdays(studio, week)
  return days.length === 7 ? '매일' : days.map((day) => WEEKDAYS[day]).join(' · ')
}
/** 월요일부터 세운 여는 요일 */
export const openWeekdays = (studio: Studio, week: RoomInput['week']): number[] => [1, 2, 3, 4, 5, 6, 0].filter((day) => week[day].open && studio.hours.week[day].open)

/** 요일마다 여는 시간과 그날의 한 시간 요금을 표에 넣는 줄로 바꾼다. */
export const weekRates = (room: Pick<RoomInput, 'week' | 'price' | 'weekendPrice'>): Rate[] =>
  // 2023-01-01 은 일요일이라 날짜가 곧 요일 차례다.
  room.week.map((hour, day) => ({ ...hour, day: String(day), price: hourPrice(room, `2023-01-0${day + 1}`) }))

/** 연습실이 한 주 가운데 가장 일찍 여는 시각과 가장 늦게 닫는 시각 */
export function openRange({ hours }: Studio): { from: Minute; to: Minute } {
  const open = hours.week.filter((hour) => hour.open)
  if (!open.length) return { from: 540, to: 1260 }
  return { from: Math.min(...open.map(({ opensAt }) => opensAt)), to: Math.max(...open.map(({ closesAt }) => closesAt)) }
}
