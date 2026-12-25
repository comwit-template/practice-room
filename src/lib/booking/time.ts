import { addDays, kstToday, type Day } from './day'

/** 하루 안의 시각은 0시부터 센 분으로 다룬다. 10:30 은 630. */
export type Minute = number
/** 시작은 들어가고 끝은 들어가지 않는다. [600, 780] 은 10시부터 오후 1시 앞까지. */
export type Span = [from: Minute, to: Minute]
export type Now = { day: Day; minute: Minute }

const two = (value: number) => String(value).padStart(2, '0')

/** 630 → '10:30' */
export const clock = (minute: Minute): string => `${two(Math.floor(minute / 60))}:${two(minute % 60)}`
/** '10:30' → 630 */
export function minuteOf(time: string): Minute {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}
/** 예약에 저장하는 시각. ('2026-12-24', 630) → '2026-12-24T10:30'. 자정을 넘기면 다음 날이 된다. */
export const momentOf = (day: Day, minute: Minute): string => `${addDays(day, Math.floor(minute / 1440))}T${clock(minute % 1440)}`
/** 저장한 시각을 몇 분 옮긴다. ('2026-12-24T10:00', -10) → '2026-12-24T09:50' */
export const shiftMoment = (moment: string, minutes: number): string => new Date(Date.parse(`${moment}:00Z`) + minutes * 60_000).toISOString().slice(0, 16)
export const dayOf = (moment: string): Day => moment.slice(0, 10)
export const timeOf = (moment: string): Minute => minuteOf(moment.slice(11, 16))

/** 630 → 오전 10:30, 840 → 오후 2:00 */
export function clockLabel(minute: Minute): string {
  const hour = Math.floor(minute / 60)
  return `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${two(minute % 60)}`
}

/** 지금 한국 날짜와 시각. 보는 사람의 시간대를 쓰지 않는다. */
export function kstNow(now = new Date()): Now {
  const day = kstToday(now)
  return { day, minute: Math.floor((now.getTime() - Date.parse(`${day}T00:00:00+09:00`)) / 60_000) }
}

/** 120 → 2시간, 90 → 1시간 30분, 30 → 30분 */
export function lengthLabel(minutes: number): string {
  const [hour, rest] = [Math.floor(minutes / 60), minutes % 60]
  return [hour && `${hour}시간`, rest && `${rest}분`].filter(Boolean).join(' ') || '0분'
}
