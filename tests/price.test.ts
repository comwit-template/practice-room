import { describe, expect, it } from 'vitest'
import { orderProblem, percentFor, quoteSeries, quoteWeek, type Room } from '@/lib/studio'
import { studioFixture } from './studio-fixture'

const { booking, series } = studioFixture.studio
const [big, small] = studioFixture.rooms.map((room) => ({ ...room, id: room.slug }) as Room)
const [weekday, saturday, sunday] = ['2026-12-28', '2026-12-26', '2026-12-27']

describe('한 주의 값', () => {
  it('한 시간 요금에 시간을 곱하고, 한 시간이 안 되는 만큼은 나눈다', () => {
    expect(quoteWeek({ room: big, day: weekday }, 120, 0)).toEqual({ lines: [{ label: '큰방', detail: '60,000원 × 2시간', amount: 120000 }], total: 120000 })
    expect(quoteWeek({ room: big, day: weekday }, 150, 0).total).toBe(150000)
    expect(quoteWeek({ room: { ...big, price: 10000 }, day: weekday }, 130, 0).total).toBe(21667)
  })
  it('토요일과 일요일에는 주말 요금을 쓴다', () => {
    for (const day of [saturday, sunday]) expect(quoteWeek({ room: big, day }, 120, 0).total).toBe(160000)
  })
  it('할인은 그 주의 줄로 따로 적고, 줄을 더하면 그 주의 값이다', () => {
    const { lines, total } = quoteWeek({ room: big, day: weekday }, 120, 5)
    expect(lines.at(-1)).toEqual({ label: '이어서 쓰는 할인', detail: '5%', amount: -6000 })
    expect(lines.reduce((sum, { amount }) => sum + amount, 0)).toBe(total)
  })
})

describe('여러 주의 총액', () => {
  const weeks = (count: number, room = big) => Array.from({ length: count }, () => ({ room, day: weekday }))
  it('예약하는 주 수에 맞는 할인을 모든 주에 쓰고, 한 주를 빼면 바로 다시 센다', () => {
    expect([1, 3, 4, 7, 8].map((count) => percentFor(series.discounts, count))).toEqual([0, 0, 5, 5, 10])
    expect(quoteSeries(weeks(8), 120, series.discounts)).toMatchObject({ percent: 10, full: 960000, off: 96000, total: 864000 })
    expect(quoteSeries(weeks(7), 120, series.discounts)).toMatchObject({ percent: 5, full: 840000, off: 42000, total: 798000 })
    expect(quoteSeries(weeks(3), 120, series.discounts)).toMatchObject({ percent: 0, off: 0, total: 360000 })
  })
  it('바꾼 주는 옮긴 방의 요금으로 센다', () => {
    const quote = quoteSeries([...weeks(3), ...weeks(1, small)], 120, [])
    expect(quote.weeks.map(({ total }) => total)).toEqual([120000, 120000, 120000, 60000])
    expect(quote.total).toBe(420000)
  })
  it('반올림해도 주마다의 값을 더하면 총액이다', () => {
    const quote = quoteSeries(weeks(8, { ...big, price: 11111 }), 100, [{ weeks: 2, percent: 7 }])
    expect(quote.weeks.reduce((sum, { total }) => sum + total, 0)).toBe(quote.total)
    expect(quote.full - quote.off).toBe(quote.total)
    expect(quoteSeries([], 120, series.discounts)).toEqual({ percent: 0, weeks: [], full: 0, off: 0, total: 0 })
  })
})

it('최소보다 짧거나, 단위에 맞지 않거나, 정원을 넘으면 까닭을 말한다', () => {
  const problem = (room: Room, change: Partial<{ minutes: number; people: number }> = {}) => orderProblem(room, booking.unit, { minutes: 120, people: 4, ...change })
  expect(problem(big)).toBeNull()
  expect(problem(big, { minutes: 60 })).toContain('2시간부터')
  expect(problem(small, { minutes: 60 })).toBeNull()
  expect(problem(big, { minutes: 150 })).toContain('이용 시간을 다시')
  expect(problem(big, { minutes: 540 })).toContain('8시간까지')
  expect(problem(big, { people: 11 })).toContain('10명까지')
})
