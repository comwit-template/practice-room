import { describe, expect, it } from 'vitest'
import { addDays, daysFrom, minuteOf, weekday, workSpans, type DaySheet, type Span } from '@/lib/booking'
import {
  bookable, changesParam, checkBooking, firstDay, fillTaken, planSeries, quoteSeries, readChanges, seriesDays, seriesStarts, swapsFor, weekRates,
  type Changes, type RentCalendar, type Room, type SeriesBase,
} from '@/lib/studio'
import { studioFixture } from './studio-fixture'

// 2027-01-04 는 월요일이다. 앞뒤로 비우는 시간 없이 날마다 9시부터 18시까지 연다.
const today = '2027-01-04'
const at = minuteOf
const studio = { ...studioFixture.studio, booking: { step: 30, unit: 30, before: 0, after: 0, lead: 60, months: 3 } }
const rooms = studioFixture.rooms.map((room) => ({ ...room, week: studio.hours.week, id: `id-${room.slug}` }) as Room)
const [big, small] = rooms
/** busy 는 { 방: { 날짜: 찬 시간 } } */
function calendarOf(busy: Record<string, Record<string, Span[]>> = {}, minute = 0, info = studio): RentCalendar {
  const sheets = (room: Room): DaySheet[] => daysFrom(today, addDays(today, 90)).map((day) => ({ day, windows: workSpans(info.hours, weekRates(room), day), busy: busy[room.slug]?.[day] ?? [] }))
  return { now: { day: today, minute }, rooms: Object.fromEntries(rooms.map((room) => [room.id, sheets(room)])) }
}
const base = (change: Partial<SeriesBase> = {}): SeriesBase => ({ room: big, weekday: 1, start: at('14:00'), minutes: 120, people: 4, weeks: 8, ...change })
const days = seriesDays(today)
const states = (calendar: RentCalendar, change?: Partial<SeriesBase>, changes?: Changes) => planSeries(studio, rooms, calendar, base(change), changes).map(({ state }) => state)
const span = (from: string, to: string): Span => [at(from), at(to)]

describe('여덟 주의 날짜', () => {
  it('고른 요일이 처음 오는 날부터 한 주씩 이어지고 해를 넘긴다', () => {
    expect(days).toEqual(['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'])
    expect([1, 2, 0].map((wanted) => firstDay({ day: today, minute: 0 }, wanted, at('14:00'), 60))).toEqual(['2027-01-04', '2027-01-05', '2027-01-10'])
    expect(seriesDays('2026-12-25')[1]).toBe('2027-01-01')
  })
  it('오늘이 그 요일이어도 시각이 지났거나 너무 가까우면 다음 주부터 센다', () => {
    const first = (minute: string) => firstDay({ day: today, minute: at(minute) }, 1, at('14:00'), 60)
    expect([first('13:00'), first('13:01'), first('20:00')]).toEqual([today, days[1], days[1]])
  })
})

describe('자리 여덟 개에 놓는다', () => {
  it('비어 있으면 모두 그대로, 고른 주 수를 넘는 자리는 비운다', () => {
    expect(states(calendarOf())).toEqual(Array(8).fill('open'))
    expect(states(calendarOf(), { weeks: 3 })).toEqual(['open', 'open', 'open', 'out', 'out', 'out', 'out', 'out'])
  })
  it('조금이라도 겹치는 주만 찬 자리로 보인다', () => {
    const busy = { big: { [days[1]]: [span('15:30', '17:00')], [days[2]]: [span('12:00', '14:30')], [days[3]]: [span('12:00', '14:00'), span('16:00', '18:00')], [days[4]]: [span('14:30', '15:00')] }, small: { [days[0]]: [span('09:00', '18:00')] } }
    // 맞닿기만 한 넷째 주는 비어 있고, 다른 방이 찬 첫째 주도 비어 있다.
    expect(states(calendarOf(busy))).toEqual(['open', 'taken', 'taken', 'open', 'taken', 'open', 'open', 'open'])
    // 길이를 늘리면 넷째 주도 겹친다.
    expect(states(calendarOf(busy), { minutes: 150 })[3]).toBe('taken')
  })
  it('쉬는 날은 찬 것과 다르게 보인다', () => {
    const info = { ...studio, hours: { ...studio.hours, closures: [{ day: '02-08', name: '설 연휴' }] } }
    expect(planSeries(info, rooms, calendarOf({}, 0, info), base()).map(({ state }) => state)[5]).toBe('closed')
    expect(swapsFor(info, rooms, calendarOf({}, 0, info), base(), days[5])).toEqual({ times: [], rooms: [] })
  })
  it('한 주만 빼거나 시각이나 방을 바꾸고, 다른 주는 건드리지 않는다', () => {
    const calendar = calendarOf({ big: { [days[1]]: [span('14:00', '16:00')], [days[2]]: [span('09:00', '18:00')] } })
    const changes: Changes = { [days[1]]: { room: 'big', start: at('12:00') }, [days[2]]: { room: 'small', start: at('14:00') }, [days[7]]: 'out' }
    const spots = planSeries(studio, rooms, calendar, base(), changes)
    expect(spots.map(({ state }) => state)).toEqual(['open', 'moved', 'moved', 'open', 'open', 'open', 'open', 'out'])
    expect(spots.slice(0, 4).map(({ room, start }) => [room.slug, start])).toEqual([['big', 840], ['big', 720], ['small', 840], ['big', 840]])
    expect(bookable(spots)).toHaveLength(7)
    // 그 주만 작은방 요금이다. 일곱 주라 5%를 뺀다.
    expect(quoteSeries(bookable(spots), 120, studio.series.discounts).total).toBe((120000 * 6 + 60000) * 0.95)
  })
  it('바꾼 자리가 그 사이 찼으면 다시 찬 자리로 돌아온다', () => {
    const busy = { big: { [days[1]]: [span('12:00', '16:00')] } }
    expect(states(calendarOf(busy), {}, { [days[1]]: { room: 'big', start: at('12:00') } })[1]).toBe('taken')
    expect(states(calendarOf(busy), {}, { [days[1]]: { room: '없는방', start: at('12:00') } })[1]).toBe('taken')
  })
})

describe('찬 주에 대신 고를 것', () => {
  const calendar = calendarOf({ big: { [days[1]]: [span('13:30', '15:00')], [days[2]]: [span('09:00', '18:00')] }, small: { [days[1]]: [span('15:00', '16:00')] } })
  it('같은 날 가까운 시각 넷과, 같은 시각에 빈 다른 방을 준다', () => {
    const swaps = swapsFor(studio, rooms, calendar, base(), days[1])
    expect(swaps.times.map(({ start }) => start)).toEqual([at('11:30'), at('15:00'), at('15:30'), at('16:00')])
    // 작은방은 15시부터 차 있어 두 시간을 다 쓰지 못한다.
    expect(swaps.rooms).toEqual([])
    expect(swapsFor(studio, rooms, calendar, base({ minutes: 60, room: small }), days[2]).rooms).toEqual([])
    expect(swapsFor(studio, rooms, calendar, base(), days[2])).toEqual({ times: [], rooms: [{ room: small, start: at('14:00') }] })
  })
  it('정원이 모자란 방은 주지 않는다', () => {
    expect(swapsFor(studio, rooms, calendar, base({ people: 5 }), days[2]).rooms).toEqual([])
  })
  it('준 것은 모두 실제로 신청할 수 있고, 한 번에 맞추면 찬 자리가 남지 않는다', () => {
    for (const day of days) {
      const { times, rooms: others } = swapsFor(studio, rooms, calendar, base(), day)
      for (const { room, start } of [...times, ...others]) {
        const input = { weeks: [{ roomId: room.id, day, start }], minutes: 120, people: 4, total: quoteSeries([{ room, day }], 120, []).total }
        expect(checkBooking({ studio, rooms, now: calendar.now, sheetOn: (id, on) => calendar.rooms[id].find((sheet) => sheet.day === on) }, input), `${day} ${start}`).toHaveProperty('weeks')
      }
    }
    const filled = fillTaken(studio, rooms, calendar, base(), planSeries(studio, rooms, calendar, base()))
    expect(filled).toEqual({ [days[1]]: { room: 'big', start: at('15:00') }, [days[2]]: { room: 'small', start: at('14:00') } })
    expect(states(calendar, {}, filled)).toEqual(['open', 'moved', 'moved', 'open', 'open', 'open', 'open', 'open'])
  })
})

it('시작 시각마다 여덟 주 가운데 빈 주를 센다. 자리에 놓았을 때와 늘 같다', () => {
  const calendar = calendarOf({ big: { [days[1]]: [span('13:30', '15:00')], [days[2]]: [span('09:00', '18:00')] } }, at('10:00'))
  const starts = seriesStarts(studio, calendar, base())
  expect([starts[0].start, starts.at(-1)!.start]).toEqual([at('09:00'), at('16:00')])
  for (const { start, marks, open } of starts) {
    expect(planSeries(studio, rooms, calendar, base({ start })).map(({ state }) => state === 'open'), String(start)).toEqual(marks)
    expect(open).toBe(marks.filter(Boolean).length)
  }
})

it('바꾼 것을 주소에 싣고 그대로 읽는다. 모양이 다른 것은 버린다', () => {
  const changes: Changes = { [days[1]]: 'out', [days[3]]: { room: 'small', start: at('09:30') } }
  expect(changesParam(changes)).toBe('20270111.x_20270125.small.0930')
  expect(readChanges(changesParam(changes))).toEqual(changes)
  expect(readChanges('20270111_abc_20270125.small.2530_x.x')).toEqual({})
  expect(readChanges(null)).toEqual({})
})

it('저장하기 전에 모든 주를 다시 보고, 찬 주의 날짜를 모두 말한다', () => {
  const calendar = calendarOf({ big: { [days[1]]: [span('14:00', '16:00')], [days[4]]: [span('15:00', '16:00')] } })
  const check = (weeks: { roomId: string; day: string; start: number }[], total = quoteSeries(weeks.map(({ day }) => ({ room: big, day })), 120, studio.series.discounts).total) =>
    checkBooking({ studio, rooms, now: calendar.now, sheetOn: (id, day) => calendar.rooms[id]?.find((sheet) => sheet.day === day) }, { weeks, minutes: 120, people: 4, total })
  const weeks = days.map((day) => ({ roomId: big.id, day, start: at('14:00') }))
  expect(check(weeks)).toEqual({ error: expect.stringMatching(/^1월 11일 \(월\), 2월 1일 \(월\) 예약이 마감됐습니다/) })
  expect(check(weeks.filter((_, index) => index !== 1 && index !== 4))).toHaveProperty('weeks.length', 6)
  expect(check([weeks[0]], 1)).toEqual({ error: expect.stringContaining('요금이 변경됐습니다') })
  expect(check([{ ...weeks[0], roomId: '없음' }], 0)).toEqual({ error: expect.stringContaining('대관할 수 없는 연습실') })
  expect(check([{ ...weeks[0], day: addDays(today, 200) }])).toEqual({ error: expect.stringContaining('아직 예약을 받지 않는') })
  expect(weekday(days[7])).toBe(1)
})
