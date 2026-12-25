import { addDays, clock, minuteOf, startsOn, weekday, type Day, type DaySheet, type Minute, type Now } from '@/lib/booking'
import { orderProblem } from './price'
import { WEEKS } from './schema'
import type { RentCalendar, Room, Studio } from './types'

/**
 * 매주 같은 시각을 여덟 주까지 이어서 고르는 규칙. 첫 화면, 예약, 테스트가 모두 이 파일을 쓴다.
 *
 *   방, 요일, 시각, 길이를 고른다 → 앞으로 여덟 주가 자리 표시 여덟 개에 놓인다 → 찬 주만 빼거나 바꾼다
 */
export type SeriesBase = { room: Room; weekday: number; start: Minute; minutes: number; people: number; weeks: number }
/** 한 주만 바꾼 것. 뺐거나, 그날의 다른 방과 시각으로 옮겼다. */
export type Change = 'out' | { room: string; start: Minute }
export type Changes = Record<Day, Change>
/** open 비어 있음, moved 바꿔서 됨, taken 이미 참, closed 쉬는 날, out 예약하지 않음 */
export type SpotState = 'open' | 'moved' | 'taken' | 'closed' | 'out'
export type Spot = { index: number; day: Day; state: SpotState; room: Room; start: Minute }
/** 찬 주에 대신 고를 수 있는 것. 같은 방의 가까운 시각과 같은 시각의 다른 방 */
export type Swap = { room: Room; start: Minute }

export const sheetOf = (calendar: RentCalendar, room: Room, day: Day): DaySheet | undefined => calendar.rooms[room.id]?.find((sheet) => sheet.day === day)

/** 고른 요일이 처음 오는 날. 오늘이 그 요일이어도 시각이 지났거나 너무 가까우면 다음 주부터 센다. */
export function firstDay(now: Now, wanted: number, start: Minute, lead: number): Day {
  const ahead = (wanted - weekday(now.day) + 7) % 7
  return addDays(now.day, ahead === 0 && start < now.minute + lead ? 7 : ahead)
}

/** 여덟 자리의 날짜. 늘 한 주씩 떨어져 있다. */
export const seriesDays = (first: Day): Day[] => Array.from({ length: WEEKS }, (_, index) => addDays(first, index * 7))

/** 그 방을 그날 그 시각에 쓸 수 있는지. 정원과 최소·최대 시간도 함께 본다. */
function fits(studio: Studio, calendar: RentCalendar, room: Room, day: Day, start: Minute, { minutes, people }: Pick<SeriesBase, 'minutes' | 'people'>): boolean {
  const sheet = sheetOf(calendar, room, day)
  return Boolean(sheet) && orderProblem(room, studio.booking.unit, { minutes, people }) === null && startsOn(sheet!, minutes, studio.booking, calendar.now).includes(start)
}

/** 고른 것과 바꾼 것을 여덟 자리에 놓는다. 바꾼 자리가 그 사이 찼으면 다시 찬 자리로 보인다. */
export function planSeries(studio: Studio, rooms: Room[], calendar: RentCalendar, base: SeriesBase, changes: Changes = {}): Spot[] {
  return seriesDays(firstDay(calendar.now, base.weekday, base.start, studio.booking.lead)).map((day, index) => {
    const change = changes[day]
    const own = { index, day, room: base.room, start: base.start }
    if (index >= base.weeks || change === 'out') return { ...own, state: 'out' }
    const moved = change && rooms.find(({ slug }) => slug === change.room)
    if (moved && fits(studio, calendar, moved, day, change.start, base)) {
      const same = moved.id === base.room.id && change.start === base.start
      return { index, day, room: moved, start: change.start, state: same ? 'open' : 'moved' }
    }
    if (fits(studio, calendar, base.room, day, base.start, base)) return { ...own, state: 'open' }
    return { ...own, state: rooms.some((room) => sheetOf(calendar, room, day)?.windows.length) ? 'taken' : 'closed' }
  })
}

/** 예약에 들어가는 자리 */
export const bookable = (spots: Spot[]): Spot[] => spots.filter(({ state }) => state === 'open' || state === 'moved')

/** 그날 대신 고를 수 있는 것. 가까운 시각은 가까운 차례로 넷, 다른 방은 같은 시각만 준다. */
export function swapsFor(studio: Studio, rooms: Room[], calendar: RentCalendar, base: SeriesBase, day: Day): { times: Swap[]; rooms: Swap[] } {
  const sheet = sheetOf(calendar, base.room, day)
  const starts = sheet ? startsOn(sheet, base.minutes, studio.booking, calendar.now) : []
  const near = starts
    .filter((start) => start !== base.start && fits(studio, calendar, base.room, day, start, base))
    .sort((a, b) => Math.abs(a - base.start) - Math.abs(b - base.start) || a - b)
    .slice(0, 4)
    .sort((a, b) => a - b)
  return {
    times: near.map((start) => ({ room: base.room, start })),
    rooms: rooms.filter((room) => room.id !== base.room.id && fits(studio, calendar, room, day, base.start, base)).map((room) => ({ room, start: base.start })),
  }
}

/** 찬 주를 모두 가장 덜 달라지는 것으로 바꾼다. 두 시간 안의 시각이 먼저고, 없으면 같은 시각의 다른 방, 그래도 없으면 그날의 다른 시각이다. */
export function fillTaken(studio: Studio, rooms: Room[], calendar: RentCalendar, base: SeriesBase, spots: Spot[]): Changes {
  const found: Changes = {}
  for (const { day, state } of spots) {
    if (state !== 'taken') continue
    const swaps = swapsFor(studio, rooms, calendar, base, day)
    const [near] = [...swaps.times].sort((a, b) => Math.abs(a.start - base.start) - Math.abs(b.start - base.start))
    const pick = near && Math.abs(near.start - base.start) <= 120 ? near : (swaps.rooms[0] ?? near)
    if (pick) found[day] = { room: pick.room.slug, start: pick.start }
  }
  return found
}

/** 그 요일에 고를 수 있는 시작 시각과, 여덟 주 가운데 비어 있는 주. 한 주도 비지 않은 시각은 open 이 0 이다. */
export function seriesStarts(studio: Studio, calendar: RentCalendar, base: Omit<SeriesBase, 'start'>): { start: Minute; marks: boolean[]; open: number }[] {
  const { step, lead } = studio.booking
  const windows = calendar.rooms[base.room.id]?.filter(({ day }) => weekday(day) === base.weekday).flatMap((sheet) => sheet.windows) ?? []
  const starts = new Set(windows.flatMap(([from, to]) => Array.from({ length: Math.max(0, Math.floor((to - from - base.minutes) / step) + 1) }, (_, index) => from + index * step)))
  return [...starts]
    .sort((a, b) => a - b)
    .map((start) => {
      const marks = seriesDays(firstDay(calendar.now, base.weekday, start, lead)).map((day) => fits(studio, calendar, base.room, day, start, base))
      return { start, marks, open: marks.filter(Boolean).length }
    })
}

/** 바꾼 것을 주소에 싣는 모양. 20260107.x 는 뺀 주, 20260114.barre.1900 은 옮긴 주 */
export const changesParam = (changes: Changes): string =>
  Object.entries(changes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, change]) => [day.replaceAll('-', ''), ...(change === 'out' ? ['x'] : [change.room, clock(change.start).replace(':', '')])].join('.'))
    .join('_')

/** 주소는 누구나 고칠 수 있으므로 모양이 맞는 것만 읽는다. 지금도 되는지는 planSeries 가 다시 본다. */
export function readChanges(value: string | null): Changes {
  const changes: Changes = {}
  for (const part of (value ?? '').split('_').slice(0, WEEKS)) {
    const [, year, month, date, how] = part.match(/^(\d{4})(\d{2})(\d{2})\.(.+)$/) ?? []
    if (!how) continue
    const [, room, hour, minute] = how.match(/^([a-z0-9-]+)\.([01]\d|2[0-3])([0-5]\d)$/) ?? []
    if (how === 'x') changes[`${year}-${month}-${date}`] = 'out'
    else if (room) changes[`${year}-${month}-${date}`] = { room, start: minuteOf(`${hour}:${minute}`) }
  }
  return changes
}
