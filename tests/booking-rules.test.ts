import { describe, expect, it } from 'vitest'
import {
  addDays, addMonths, bookableUntil, clockLabel, formatPhone, isDay, joinSlots, kstNow, kstToday, lengthLabel, longestFrom, minuteOf, momentOf, monthDays,
  occupiedSpan, openSpans, shiftMoment, slotsOf, startProblem, startsOn, workSpans, type DaySheet, type OpeningHours, type Rate, type Span, type TimeRule,
} from '@/lib/booking'
import { bookingCode, readCode } from '@/lib/studio'

const at = minuteOf
const day = (opensAt: string, closesAt: string, lunch = true) => ({ open: true, opensAt: at(opensAt), closesAt: at(closesAt), lunch })
const shut = { open: false, opensAt: 0, closesAt: 0, lunch: false }
/** 월~금 10-19시, 토 9:30-14:30 점심 없이, 일 쉼 */
const hours: OpeningHours = {
  week: [shut, ...Array.from({ length: 5 }, () => day('10:00', '19:00')), day('09:30', '14:30', false)],
  lunch: { from: at('13:00'), to: at('14:00') },
  closures: [{ day: '12-25', name: '성탄절' }, { day: '2027-02-08', name: '설 연휴' }],
}
const rule: TimeRule = { step: 30, before: 0, after: 10, lead: 60, months: 2 }
const monday = '2026-12-28'
const early = { day: '2026-12-24', minute: 0 }
const sheet = (windows: [string, string][], busy: [string, string][] = [], on = monday): DaySheet => {
  const spans = (list: [string, string][]) => list.map(([from, to]) => [at(from), at(to)] as Span)
  return { day: on, windows: spans(windows), busy: spans(busy) }
}
const starts = (one: DaySheet, minutes: number, change: Partial<TimeRule> = {}, now = early) => startsOn(one, minutes, { ...rule, ...change }, now).map((start) => momentOf(monday, start).slice(11))
const text = (spans: Span[]) => spans.map((span) => span.map((minute) => momentOf(monday, minute).slice(11)).join('-'))

describe('한국 날짜와 시각', () => {
  it('보는 곳의 시간대와 상관없이 한국 시각을 쓴다', () => {
    expect(kstToday(new Date('2026-12-24T14:59:59Z'))).toBe('2026-12-24')
    expect(kstNow(new Date('2026-12-24T15:00:00Z'))).toEqual({ day: '2026-12-25', minute: 0 })
    expect(kstNow(new Date('2026-12-24T01:30:00Z'))).toEqual({ day: '2026-12-24', minute: at('10:30') })
  })
  it('해와 윤년을 넘겨 더하고, 없는 날짜를 가려낸다', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect([isDay('2028-02-29'), isDay('2027-02-29'), isDay('2026-1-1')]).toEqual([true, false, false])
    expect(addMonths('2026-11', 3)).toBe('2027-02')
    expect(monthDays('2027-02')).toHaveLength(28)
    expect(bookableUntil('2026-12-24', 2)).toBe('2027-02-25')
    expect(bookableUntil('2026-12-31', 2)).toBe('2027-03-01')
  })
  it('시각을 저장하는 모양과 읽는 말로 바꾼다', () => {
    expect(momentOf('2026-12-31', at('23:50') + 20)).toBe('2027-01-01T00:10')
    expect([at('00:00'), at('09:30'), at('12:00'), at('20:30')].map(clockLabel)).toEqual(['오전 12:00', '오전 9:30', '오후 12:00', '오후 8:30'])
  })
})

describe('차지하는 칸', () => {
  it('시간 단위는 10분씩 세고 끝 시각을 세지 않는다', () => {
    expect(slotsOf('time', '2026-12-24T09:40', '2026-12-24T10:10')).toEqual(['2026-12-24T09:40', '2026-12-24T09:50', '2026-12-24T10:00'])
    expect(() => slotsOf('time', '2026-12-24T09:05', '2026-12-24T10:00')).toThrow('10분')
  })
  it('이어진 칸을 한 덩어리로 묶는다', () => {
    expect(joinSlots([700, 600, 620, 610])).toEqual([[600, 630], [700, 710]])
  })
})

describe('여는 시간', () => {
  it('점심시간을 빼고, 점심이 없는 요일은 나누지 않는다', () => {
    expect(text(openSpans(hours, monday))).toEqual(['10:00-13:00', '14:00-19:00'])
    expect(text(openSpans(hours, '2026-12-26'))).toEqual(['09:30-14:30'])
  })
  it('쉬는 요일, 해마다 쉬는 날, 그해만 쉬는 날에는 열지 않는다', () => {
    for (const closed of ['2026-12-27', '2026-12-25', '2030-12-25', '2027-02-08']) expect(openSpans(hours, closed), closed).toEqual([])
    expect(openSpans(hours, '2028-02-08')).not.toEqual([])
  })
  it('자원마다 다른 시간표를 가게가 여는 시간 안에서만 연다', () => {
    const rate = (days: string, opensAt: string, closesAt: string, open = true): Rate => ({ day: days, open, price: 0, opensAt: at(opensAt), closesAt: at(closesAt) })
    expect(text(workSpans(hours, [rate('1', '08:00', '12:00')], monday))).toEqual(['10:00-12:00'])
    expect(text(workSpans(hours, [rate('1', '12:30', '22:00')], monday))).toEqual(['12:30-13:00', '14:00-19:00'])
    // 하루에 두 번 나누어 일해도 되고, 일하지 않는 요일은 비어 있다.
    expect(text(workSpans(hours, [rate('1', '10:00', '11:00'), rate('1', '17:00', '19:00')], monday))).toEqual(['10:00-11:00', '17:00-19:00'])
    expect(workSpans(hours, [rate('2', '10:00', '19:00')], monday)).toEqual([])
    // 날짜로 정한 시간이 요일보다 먼저다.
    expect(text(workSpans(hours, [rate('1', '10:00', '19:00'), rate(monday, '15:00', '17:00')], monday))).toEqual(['15:00-17:00'])
    expect(workSpans(hours, [rate('1', '10:00', '19:00'), rate(monday, '00:00', '24:00', false)], monday)).toEqual([])
    // 가게가 쉬는 날에는 자원의 시간표가 있어도 열지 않는다.
    expect(workSpans(hours, [rate('5', '10:00', '19:00')], '2026-12-25')).toEqual([])
  })
})

describe('고를 수 있는 시각', () => {
  it('점심과 마감 전에 끝나는 시각만 준다', () => {
    const lunch = sheet([['11:00', '13:00'], ['14:00', '15:00']])
    expect(starts(lunch, 30)).toEqual(['11:00', '11:30', '12:00', '12:30', '14:00', '14:30'])
    expect(starts(lunch, 60)).toEqual(['11:00', '11:30', '12:00', '14:00'])
    expect(starts(lunch, 90)).toEqual(['11:00', '11:30'])
  })
  it('앞뒤 예약과 겹치지 않고, 정리 시간까지 비어 있어야 한다', () => {
    // 11:00 에 시작한 30분 예약은 정리 시간까지 11:40 까지 찬다.
    const busy = sheet([['10:00', '13:00']], [['11:00', '11:40']])
    expect(starts(busy, 30)).toEqual(['10:00', '12:00', '12:30'])
    // 10:30 은 11:00 에 끝나지만 정리할 시간이 없다.
    expect(starts(busy, 30, { after: 0 })).toEqual(['10:00', '10:30', '12:00', '12:30'])
  })
  it('시작하기 전의 준비 시간도 앞 예약과 겹치지 않아야 한다', () => {
    // 12:00–14:00 예약은 준비 10분, 정리 20분을 넣어 11:50 부터 14:20 까지 찬다.
    const gap = { before: 10, after: 20 }
    expect(occupiedSpan(at('12:00'), 120, gap)).toEqual([at('11:50'), at('14:20')])
    const busy = sheet([['09:00', '18:00']], [['11:50', '14:20']])
    // 앞 예약은 11:30 까지 끝나야 하고(정리 20분 → 11:50), 뒤 예약은 14:30 부터다(준비 10분 → 14:20).
    expect(starts(busy, 120, gap)).toEqual(['09:00', '09:30', '14:30', '15:00', '15:30', '16:00'])
    // 준비나 정리가 10분만 늘어도 붙어 있던 자리는 사라진다.
    expect(starts(busy, 120, { ...gap, before: 20 })).toEqual(['09:00', '09:30', '15:00', '15:30', '16:00'])
    expect(starts(busy, 120, { ...gap, after: 30 })).toEqual(['09:00', '14:30', '15:00', '15:30', '16:00'])
  })
  it('준비와 정리는 여는 시간 밖으로 넘어가도 되고, 하루를 넘는 만큼은 자른다', () => {
    const gap = { before: 30, after: 30 }
    expect(starts(sheet([['09:00', '11:00']]), 120, gap)).toEqual(['09:00'])
    expect(occupiedSpan(0, 1440, gap)).toEqual([0, 1440])
    expect(shiftMoment('2026-12-31T23:50', 20)).toBe('2027-01-01T00:10')
    expect([lengthLabel(120), lengthLabel(90), lengthLabel(30)]).toEqual(['2시간', '1시간 30분', '30분'])
  })
  it('다음 예약과 닫는 시각 앞에서 멈추는 가장 긴 시간을 잰다', () => {
    const gapped = { ...rule, before: 10, after: 20 }
    const busy = sheet([['09:00', '18:00']], [['11:50', '14:20']])
    const longest = (start: string) => longestFrom(busy, at(start), gapped)
    expect([longest('09:00'), longest('09:30'), longest('11:30'), longest('12:00'), longest('14:00')]).toEqual([150, 120, 0, 0, 0])
    expect([longest('14:20'), longest('14:30'), longest('17:30'), longest('18:00')]).toEqual([0, 210, 30, 0])
    // 잰 만큼은 늘 고를 수 있고, 10분만 더 길어도 고를 수 없다.
    for (const start of ['09:00', '14:30']) {
      expect(startProblem(busy, at(start), longest(start), gapped, early)).toBeNull()
      expect(startProblem(busy, at(start), longest(start) + 10, gapped, early)).not.toBeNull()
    }
  })
  it('지난 시각과 너무 가까운 시각을 뺀다', () => {
    const one = sheet([['10:00', '13:00']])
    expect(starts(one, 30, {}, { day: monday, minute: at('10:45') })).toEqual(['12:00', '12:30'])
    expect(starts(one, 30, {}, { day: addDays(monday, 1), minute: 0 })).toEqual([])
  })
  it('서버가 거절할 때 까닭을 말한다', () => {
    const one = sheet([['10:00', '13:00'], ['14:00', '19:00']], [['15:00', '15:40']])
    const problem = (start: string, minutes = 30, now = early) => startProblem(one, at(start), minutes, rule, now)
    expect(problem('10:00')).toBeNull()
    expect(problem('13:00')).toContain('여는 시간에 맞지 않는')
    expect(problem('12:30', 60)).toContain('여는 시간에 맞지 않는')
    expect(problem('18:30', 60)).toContain('여는 시간에 맞지 않는')
    expect(problem('10:10')).toContain('시각을 다시')
    expect(problem('15:00')).toContain('방금 찬')
    expect(problem('10:00', 30, { day: monday, minute: at('09:30') })).toContain('너무 가까운')
    expect(startProblem(undefined, 600, 30, rule, early)).toContain('아직')
    expect(startProblem(sheet([]), 600, 30, rule, early)).toContain('쉬는 날')
  })
})

it('전화번호와 예약번호를 같은 모양으로 맞춘다', () => {
  expect(['01012345678', '0212345678', '021234567', '0101', '010-1234-56789'].map(formatPhone)).toEqual([
    '010-1234-5678', '02-1234-5678', '02-123-4567', '010-1', '010-1234-5678',
  ])
  const code = bookingCode()
  expect(code).toMatch(/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/)
  expect(readCode(` ${code.toLowerCase().replace('-', ' ')} `)).toBe(code)
})
