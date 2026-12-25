import { lengthLabel, weekday, type Day } from '@/lib/booking'
import type { Quote, QuoteLine, Room, RoomInput, Studio } from './types'

/**
 * 요금을 계산하는 유일한 곳. 화면, 견본, 서버가 모두 이 파일을 쓴다.
 *
 *   한 주   = 한 시간 요금(평일·주말) × 시간 − 이어서 쓰는 할인
 *   총액    = 예약하는 주의 합
 *
 * 할인은 주마다 따로 빼서 저장한다. 나중에 한 주를 취소해도 남은 주의 값은 그대로다.
 */
export type WeekOrder = { room: Pick<Room, 'name' | 'price' | 'weekendPrice'>; day: Day }
export type SeriesQuote = {
  /** 이어서 쓰는 할인(%). 없으면 0 */
  percent: number
  weeks: Quote[]
  /** 할인 전의 합과 할인한 돈 */
  full: number
  off: number
  total: number
}
type Discounts = Studio['series']['discounts']

export const won = (amount: number): string => `${amount.toLocaleString('ko-KR')}원`
export const isWeekend = (day: Day): boolean => [0, 6].includes(weekday(day))
/** 그날의 한 시간 요금 */
export const hourPrice = (room: Pick<RoomInput, 'price' | 'weekendPrice'>, day: Day): number => (isWeekend(day) ? room.weekendPrice : room.price)

/** 그 주 수로 받는 할인. 여러 단계에 들면 가장 큰 것을 쓴다. */
export const percentFor = (discounts: Discounts, weeks: number): number => Math.max(0, ...discounts.filter((step) => weeks >= step.weeks).map(({ percent }) => percent))

/** 한 주의 값. 한 시간이 안 되는 만큼은 나누고 원 단위로 반올림한다. */
export function quoteWeek({ room, day }: WeekOrder, minutes: number, percent: number): Quote {
  const hourly = hourPrice(room, day)
  const amount = Math.round((hourly * minutes) / 60)
  const lines: QuoteLine[] = [{ label: room.name, detail: `${won(hourly)} × ${lengthLabel(minutes)}`, amount }]
  const off = Math.round((amount * percent) / 100)
  if (off) lines.push({ label: '이어서 쓰는 할인', detail: `${percent}%`, amount: -off })
  return { lines, total: amount - off }
}

export function quoteSeries(weeks: WeekOrder[], minutes: number, discounts: Discounts): SeriesQuote {
  const percent = percentFor(discounts, weeks.length)
  const quotes = weeks.map((week) => quoteWeek(week, minutes, percent))
  const [full, total] = [quotes.reduce((sum, { lines }) => sum + lines[0].amount, 0), quotes.reduce((sum, quote) => sum + quote.total, 0)]
  return { percent, weeks: quotes, full, off: full - total, total }
}

/** 고를 수 없는 시간과 인원이면 까닭을 준다. 서버와 견본이 저장하기 전에 본다. */
export function orderProblem(room: Room, unit: number, { minutes, people }: { minutes: number; people: number }): string | null {
  if (minutes < room.minMinutes) return `${room.name} 방은 ${lengthLabel(room.minMinutes)}부터 빌릴 수 있어요.`
  if (minutes > room.maxMinutes) return `${room.name} 방은 ${lengthLabel(room.maxMinutes)}까지 빌릴 수 있어요.`
  if ((minutes - room.minMinutes) % unit) return '이용 시간을 다시 골라 주세요.'
  if (people > room.maxPeople) return `${room.name} 방은 ${room.maxPeople}명까지 들어올 수 있어요.`
  return null
}
