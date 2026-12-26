import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Database } from '@/server/db'
import { bookings, resourceSlots } from '@/server/db/schema'
import { studioFixture } from './studio-fixture'
import { temporaryDb } from './helpers'

const context = vi.hoisted(() => ({
  db: null as Database | null,
  session: null as { user: { id: string; role: string; banned: boolean } } | null,
}))
vi.mock('@/server/db', () => ({ getDb: async () => context.db! }))
vi.mock('@/server/auth/admin', () => ({ getAdminServerSession: async () => context.session }))

import { sampleFiles, seedStudio } from '../scripts/seed/studio'
import { addDays, clock, dayLabel, kstToday, minuteOf, startsOn, weekday } from '@/lib/booking'
import { isWeekend as isWeekendDay, planSeries, quoteSeries, type BookingInput, type Room } from '@/lib/studio'
import { bookingRepository } from '@/server/repository'
import { adminBooking } from '@/services/admin/api/booking'
import { adminCalendar } from '@/services/admin/api/calendar'
import { adminStudio } from '@/services/admin/api/studio'
import { adminRoom } from '@/services/admin/api/room'
import { adminMedia } from '@/services/admin/api/media'
import { booking } from '@/services/app/api/booking'
import { studio } from '@/services/app/api/studio'

const BASE = 'https://assets.invalid'
const uploads = Object.fromEntries(sampleFiles().map((file) => [file, BASE + file]))
const today = kstToday()
const day = (offset: number) => addDays(today, offset)
const all = { page: 1, limit: 20 }

let close: () => void
let rooms: Record<string, Room>
let phone = 0

type Order = Partial<BookingInput> & { day?: string }
/** 화면에서 보내는 것과 같은 신청. 사흘 뒤 한 주를 최소 시간만큼 네 명이 빌리는 것이 기본이다. */
async function request(slug: string, start: string, { day: on = day(3), ...change }: Order = {}): Promise<BookingInput> {
  const { questions, studio: info, rooms: views } = await studio.find()
  const find = (id: string) => [...views, ...Object.values(rooms)].find((item) => item.id === id)!
  const room = views.find((item) => item.slug === slug) ?? rooms[slug]
  const { weeks = [{ roomId: room.id, day: on, start: minuteOf(start) }], minutes = room.minMinutes, ...rest } = change
  return {
    weeks,
    minutes,
    people: 4,
    total: quoteSeries(weeks.map((week) => ({ room: find(week.roomId), day: week.day })), minutes, info.series.discounts).total,
    name: '김결',
    // 한 번호로 보낼 수 있는 횟수에 걸리지 않게 번호를 바꾼다.
    phone: `010-0000-${String(++phone).padStart(4, '0')}`,
    memo: '',
    answers: Object.fromEntries(questions.filter(({ required }) => required).map(({ id, options }) => [id, options[0]])),
    agreed: true,
    ...rest,
  }
}
const book = async (...args: Parameters<typeof request>) => (await booking.create(await request(...args)))[0]
/** 사흘 뒤부터 매주 같은 요일로 count 주 */
const weekly = (slug: string, start: string, count: number, skip: number[] = []) =>
  Array.from({ length: count }, (_, index) => index).filter((index) => !skip.includes(index)).map((index) => ({ roomId: rooms[slug].id, day: day(3 + index * 7), start: minuteOf(start) }))
const takenSlots = async () => (await context.db!.select().from(resourceSlots)).map(({ slot }) => slot.slice(11)).sort()
const sheetOn = async (slug: string, offset = 3) => (await booking.calendar()).rooms[rooms[slug].id][offset]
const freeOn = async (slug: string, minutes: number, offset = 3) => {
  const { now } = await booking.calendar()
  return startsOn(await sheetOn(slug, offset), minutes, studioFixture.studio.booking, now).map(clock)
}
/** 관리자가 연습실 정보를 고친다. */
async function editStudio(change: (info: typeof studioFixture.studio) => Partial<typeof studioFixture.studio>) {
  const content = await adminStudio.find()
  await adminStudio.save({ ...content, studio: { ...content.studio, ...change(content.studio) } })
}

beforeEach(async () => {
  const temporary = await temporaryDb()
  context.db = temporary.db
  context.session = { user: { id: 'admin', role: 'admin', banned: false } }
  close = temporary.close
  vi.stubEnv('COMWIT_STORAGE_PUBLIC_BASE_URL', BASE)
  await seedStudio(uploads, studioFixture)
  rooms = Object.fromEntries((await studio.find()).rooms.map((room) => [room.slug, room]))
})
afterEach(() => {
  close()
  vi.unstubAllEnvs()
})

describe('같은 방을 겹쳐서 예약할 수 없다', () => {
  it('같은 시각을 원하는 요청 여덟 개가 동시에 와도 하나만 저장한다', async () => {
    const inputs = await Promise.all(Array.from({ length: 8 }, () => request('big', '10:00')))
    const results = await Promise.allSettled(inputs.map((input) => booking.create(input)))
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    for (const result of results)
      if (result.status === 'rejected') expect(String(result.reason)).toMatch(/예약이 마감됐습니다/)
    expect(await context.db!.select().from(bookings)).toHaveLength(1)
    // 준비 10분, 두 시간, 정리 20분이라 9:50 부터 12:20 앞까지 10분 칸 열다섯 개
    const slots = await takenSlots()
    expect([slots.length, slots[0], slots.at(-1)]).toEqual([15, '09:50', '12:10'])
  })
  it('화면 검사를 모두 지나친 뒤에도 DB 가 정리 시간만 겹친 예약을 막는다', async () => {
    const row = (code: string, from: string, to: string) => ({
      code, resourceId: rooms.big.id, startsAt: `${day(3)}T${from}`, endsAt: `${day(3)}T${to}`, beforeMinutes: 10, afterMinutes: 20, people: 1,
      name: '김결', phone: '010-0000-0000', memo: '', answers: '[]', lines: '[]', total: 0,
    })
    // 쓰는 시간은 12:00 과 12:20 으로 떨어져 있지만 앞의 정리(12:20)와 뒤의 준비(12:10)가 겹친다.
    const made = await Promise.all([
      bookingRepository.create('time', [row('AAAA-AAAA', '10:00', '12:00')]),
      bookingRepository.create('time', [row('BBBB-BBBB', '12:20', '13:20')]),
    ])
    expect(made.filter(({ taken }) => !taken.length)).toHaveLength(1)
    // 거절한 예약은 예약 줄도, 겹치지 않은 나머지 칸도 남기지 않는다.
    expect(await context.db!.select().from(bookings)).toHaveLength(1)
    expect([15, 9]).toContain((await takenSlots()).length)
    // 30분 떨어지면 받는다.
    await expect(bookingRepository.create('time', [row('CCCC-CCCC', '14:00', '15:00')])).resolves.toEqual({ taken: [] })
  })
  it('길이가 달라도 겹치면 막고, 준비와 정리가 끝나는 시각부터 바로 받는다', async () => {
    await book('big', '12:00')
    for (const start of ['10:00', '10:30', '12:00', '13:30', '14:00']) await expect(book('big', start), start).rejects.toThrow('예약이 마감됐습니다')
    // 앞에서 시작해 길게 덮는 예약도 막는다.
    await expect(book('big', '09:00', { minutes: 480 })).rejects.toThrow('예약이 마감됐습니다')
    // 9:30 부터 두 시간이면 11:30 에 끝나고, 정리 20분과 다음 준비 10분이 딱 맞는다.
    expect(await freeOn('big', 120)).toEqual(['09:00', '09:30', '14:30', '15:00', '15:30', '16:00'])
    await expect(book('big', '09:30')).resolves.toMatchObject({ status: 'requested', minutes: 120 })
    await expect(book('big', '14:30', { minutes: 180 })).resolves.toMatchObject({ minutes: 180 })
    expect(await freeOn('big', 60)).toEqual([])
  })
  it('맞닿은 두 예약의 요청이 동시에 와도 둘 다 받고, 한 칸이라도 걸치면 하나만 받는다', async () => {
    const together = await Promise.all([request('big', '09:00'), request('big', '11:30')])
    await expect(Promise.all(together.map((input) => booking.create(input)))).resolves.toHaveLength(2)
    const crossing = await Promise.all([request('big', '09:00', { day: day(4) }), request('big', '11:00', { day: day(4) })])
    const results = await Promise.allSettled(crossing.map((input) => booking.create(input)))
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
  })
  it('다른 방은 같은 시각에 받는다', async () => {
    await book('big', '15:00')
    await expect(book('small', '15:00')).resolves.toMatchObject({ roomName: '작은방' })
  })
  it('준비와 정리 시간을 바꿔도 이미 받은 예약은 받을 때의 시간을 지킨다', async () => {
    const mine = await book('big', '10:00')
    await editStudio(({ booking: rule }) => ({ booking: { ...rule, before: 0, after: 60 } }))
    expect((await sheetOn('big')).busy).toEqual([[590, 740]])
    // 취소했다 되살려도 처음과 같은 칸을 잡는다.
    const before = await takenSlots()
    await adminBooking.setStatus(mine.id, 'requested', 'cancelled')
    expect(await takenSlots()).toEqual([])
    await adminBooking.setStatus(mine.id, 'cancelled', 'requested')
    expect(await takenSlots()).toEqual(before)
    // 새 예약에는 바뀐 시간을 쓴다.
    await book('big', '14:00')
    expect((await sheetOn('big')).busy).toEqual([[590, 740], [840, 1020]])
  })
})

describe('여는 시간과 최소 이용 시간을 서버가 지킨다', () => {
  it('닫는 시각을 넘기는 예약을 거절한다. 정리는 닫은 뒤로 넘어가도 된다', async () => {
    expect(await freeOn('big', 480)).toEqual(['09:00', '09:30', '10:00'])
    await expect(book('big', '16:30')).rejects.toThrow('여는 시간에 맞지 않는')
    await expect(book('big', '08:30')).rejects.toThrow('여는 시간에 맞지 않는')
    await expect(book('big', '16:00')).resolves.toBeTruthy()
    // 문 여는 시각에 시작하면 준비 시간은 문 열기 전이다.
    await expect(book('big', '09:00')).resolves.toBeTruthy()
    expect((await sheetOn('big')).busy).toEqual([[530, 680], [950, 1100]])
  })
  it('방마다 다른 시간표와 최소 이용 시간을 따른다', async () => {
    expect((await sheetOn('small')).windows).toEqual([[840, 1080]])
    await expect(book('small', '10:00')).rejects.toThrow('여는 시간에 맞지 않는')
    await expect(book('big', '14:00', { minutes: 60 })).rejects.toThrow('2시간부터')
    await expect(book('big', '14:00', { minutes: 150 })).rejects.toThrow('이용 시간을 다시')
    await expect(book('big', '09:00', { minutes: 540 })).rejects.toThrow('8시간까지')
    await expect(book('small', '14:00')).resolves.toMatchObject({ minutes: 60 })
  })
  it('연습실이 쉬는 날에는 어떤 방도 받지 않는다', async () => {
    await editStudio(({ hours }) => ({ hours: { ...hours, closures: [{ day: day(3), name: '바닥 칠' }, { day: day(4).slice(5), name: '문 연 날' }] } }))
    for (const slug of ['big', 'small']) {
      await expect(book(slug, '15:00')).rejects.toThrow('쉬는 날')
      await expect(book(slug, '15:00', { day: day(4) })).rejects.toThrow('쉬는 날')
      await expect(book(slug, '15:00', { day: day(5) })).resolves.toBeTruthy()
    }
    expect(await Promise.all([3, 4, 5].map(async (offset) => (await sheetOn('big', offset)).windows.length))).toEqual([0, 0, 1])
  })
  it('쉬는 요일을 바꾸면 달력과 신청에 바로 쓴다', async () => {
    const { id: _id, ...input } = (await adminRoom.findAll())[0]
    const off = weekday(day(3))
    await adminRoom.save(rooms.big.id, { ...input, week: input.week.map((hour, index) => (index === off ? { ...hour, open: false } : { ...hour, opensAt: 600 })) })
    expect((await sheetOn('big')).windows).toEqual([])
    await expect(book('big', '15:00')).rejects.toThrow('쉬는 날')
    // 여는 시각을 바꿔도 옛 시간이 남지 않는다.
    expect((await sheetOn('big', 4)).windows).toEqual([[600, 1080]])
  })
  it('지난 날, 너무 먼 날, 간격에 맞지 않는 시각을 거절한다', async () => {
    await expect(book('big', '10:00', { day: day(-1) })).rejects.toThrow('아직 예약을 받지 않는')
    await expect(book('big', '10:00', { day: day(120) })).rejects.toThrow('아직 예약을 받지 않는')
    await expect(book('big', '10:10')).rejects.toThrow('시각을 다시')
    await expect(book('big', '10:00', { weeks: [{ roomId: rooms.big.id, day: day(3), start: 605 }] })).rejects.toThrow('10분 단위')
    await expect(booking.create({ ...(await request('big', '10:00')), weeks: [{ roomId: rooms.big.id, day: '2026-02-30', start: 600 }] })).rejects.toThrow('날짜를 골라')
    expect(await context.db!.select().from(bookings)).toHaveLength(0)
  })
  it('동의와 필수 질문, 전화번호를 확인한다', async () => {
    await expect(book('big', '10:00', { agreed: false as true })).rejects.toThrow('개인정보')
    await expect(book('big', '10:00', { answers: {} })).rejects.toThrow('답해 주세요')
    await expect(book('big', '10:00', { phone: '1234' })).rejects.toThrow('전화번호')
  })
  it('한 번호로 한 시간에 다섯 번까지만 받는다', async () => {
    for (const offset of [3, 4, 5, 6, 7]) await book('big', '10:00', { day: day(offset), phone: '010-1111-1111' })
    await expect(book('big', '10:00', { day: day(8), phone: '010-1111-1111' })).rejects.toThrow('전화로 문의')
  })
  it('공개 달력에는 누가 예약했는지 나오지 않는다', async () => {
    await book('big', '10:00', { name: '비밀손님' })
    await adminCalendar.block({ roomId: rooms.big.id, days: [day(3)], from: 900, to: 960, reason: '비밀사정' })
    expect(JSON.stringify(await booking.calendar())).not.toMatch(/비밀/)
    expect((await sheetOn('big')).busy).toEqual([[590, 740], [900, 960]])
    expect(Object.keys(await sheetOn('big'))).toEqual(['day', 'windows', 'busy'])
  })
})

describe('총액은 서버가 다시 계산한다', () => {
  /** 사흘 뒤부터 처음 오는 그 요일 */
  const next = (wanted: number) => Array.from({ length: 7 }, (_, index) => day(index + 3)).find((one) => weekday(one) === wanted)!
  it('요일에 맞는 요금에 시간을 곱한 값과 내역을 저장한다', async () => {
    const made = await book('big', '10:00', { day: next(3), minutes: 180, people: 6 })
    expect(made).toMatchObject({ total: 180000, people: 6, minutes: 180 })
    expect(made.lines).toEqual([{ label: '큰방', detail: '60,000원 × 3시간', amount: 180000 }])
    expect(await booking.find(made.code, made.phone)).toMatchObject([{ total: 180000, lines: made.lines }])
    await expect(book('big', '10:00', { day: next(6) })).resolves.toMatchObject({ total: 160000 })
  })
  it('화면이 보낸 총액이 다르면 받지 않는다', async () => {
    await expect(book('big', '10:00', { total: 1 })).rejects.toThrow('요금이 변경됐습니다')
    const seen = await request('big', '10:00', { day: next(2) })
    const { id, ...input } = (await adminRoom.findAll())[0]
    await adminRoom.save(id, { ...input, price: 70000 })
    await expect(booking.create(seen)).rejects.toThrow('요금이 변경됐습니다')
    await expect(book('big', '10:00', { day: next(2) })).resolves.toMatchObject({ total: 140000 })
    expect(await context.db!.select().from(bookings)).toHaveLength(1)
  })
  it('요금을 올려도 이미 받은 예약의 값은 그대로다', async () => {
    const made = await book('big', '10:00')
    const { id, ...input } = (await adminRoom.findAll())[0]
    await adminRoom.save(id, { ...input, price: 999000, weekendPrice: 999000 })
    await editStudio(({ series }) => ({ series: { ...series, discounts: [{ weeks: 2, percent: 50 }] } }))
    expect(await adminBooking.find(made.id)).toMatchObject({ total: made.total, lines: made.lines })
  })
  it('정원을 넘기면 받지 않는다', async () => {
    await expect(book('big', '10:00', { people: 11 })).rejects.toThrow('10명까지')
    expect(await context.db!.select().from(bookings)).toHaveLength(0)
  })
})

describe('매주 같은 시각을 한 번에 예약한다', () => {
  it('여덟 주를 한 예약번호로 저장하고, 주마다 할인한 값을 남긴다', async () => {
    const made = await booking.create(await request('big', '10:00', { weeks: weekly('big', '10:00', 8) }))
    expect(made.map(({ day: on }) => on)).toEqual(Array.from({ length: 8 }, (_, index) => day(3 + index * 7)))
    expect(new Set(made.map(({ code }) => code)).size).toBe(1)
    const one = isWeekendDay(day(3)) ? 160000 : 120000
    for (const { lines, total } of made) {
      expect(lines.map(({ amount }) => amount)).toEqual([one, -one / 10])
      expect(total).toBe(one * 0.9)
    }
    expect(await booking.find(made[0].code, made[0].phone)).toEqual(made)
    expect(await takenSlots()).toHaveLength(15 * 8)
  })
  it('한 주만 차 있어도 아무것도 저장하지 않고, 그 주의 날짜를 알려 준다', async () => {
    await book('big', '11:00', { day: day(17) })
    const input = await request('big', '10:00', { weeks: weekly('big', '10:00', 8) })
    await expect(booking.create(input)).rejects.toThrow(`${dayLabel(day(17))} 예약이 마감됐습니다`)
    expect(await context.db!.select().from(bookings)).toHaveLength(1)
    // 그 주만 다른 방으로 바꾸거나 빼면 나머지는 그대로 받는다.
    const moved = weekly('big', '15:00', 4).map((week) => (week.day === day(17) ? { ...week, roomId: rooms.small.id } : week))
    const made = await booking.create(await request('big', '15:00', { weeks: moved, minutes: 120 }))
    expect(made.map(({ roomName }) => roomName)).toEqual(['큰방', '큰방', '작은방', '큰방'])
    await expect(booking.create(await request('big', '10:00', { weeks: weekly('big', '10:00', 8, [2]) }))).resolves.toHaveLength(7)
  })
  it('여러 주를 원하는 요청이 동시에 와서 한 주만 겹쳐도 한쪽만 통째로 저장한다', async () => {
    const [mine, other] = [weekly('big', '10:00', 5), weekly('big', '11:00', 8).slice(4)]
    const inputs = await Promise.all([request('big', '10:00', { weeks: mine }), request('big', '11:00', { weeks: other })])
    const results = await Promise.allSettled(inputs.map((input) => booking.create(input)))
    const kept = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
    expect(kept).toHaveLength(1)
    expect(await context.db!.select().from(bookings)).toHaveLength(kept[0].length)
    expect(await takenSlots()).toHaveLength(kept[0].length * 15)
  })
  it('화면 검사를 지나친 뒤에도 DB 가 겹친 주를 골라 알려 주고 모두 되돌린다', async () => {
    const row = (code: string, on: string) => ({
      code, resourceId: rooms.big.id, startsAt: `${on}T10:00`, endsAt: `${on}T12:00`, beforeMinutes: 0, afterMinutes: 0, people: 1,
      name: '김결', phone: '010-0000-0000', memo: '', answers: '[]', lines: '[]', total: 0,
    })
    await bookingRepository.create('time', [row('AAAA-AAAA', day(10))])
    expect(await bookingRepository.create('time', [row('BBBB-BBBB', day(3)), row('BBBB-BBBB', day(10)), row('BBBB-BBBB', day(17))])).toEqual({ taken: [`${day(10)}T10:00`] })
    expect(await context.db!.select().from(bookings)).toHaveLength(1)
    expect(await takenSlots()).toHaveLength(12)
  })
  it('한 주만 취소하면 그 시각만 열리고 남은 주의 값은 그대로다', async () => {
    const made = await booking.create(await request('big', '10:00', { weeks: weekly('big', '10:00', 8) }))
    const after = await booking.cancel(made[0].code, made[0].phone, [made[2].id])
    expect(after.map(({ status }) => status)).toEqual(['requested', 'requested', 'cancelled', 'requested', 'requested', 'requested', 'requested', 'requested'])
    expect(after.map(({ total }) => total)).toEqual(made.map(({ total }) => total))
    await expect(book('big', '10:00', { day: made[2].day })).resolves.toBeTruthy()
    await expect(book('big', '10:00', { day: made[3].day })).rejects.toThrow('예약이 마감됐습니다')
    // 남은 주를 한꺼번에 취소한다.
    const rest = after.filter(({ status }) => status === 'requested').map(({ id }) => id)
    expect((await booking.cancel(made[0].code, made[0].phone, rest)).every(({ status }) => status === 'cancelled')).toBe(true)
    expect(await takenSlots()).toHaveLength(15)
  })
  it('다른 분의 예약은 주의 id 를 알아도 취소하지 못한다', async () => {
    const [mine, other] = [await book('big', '10:00'), await book('small', '15:00')]
    await expect(booking.cancel(mine.code, mine.phone, [other.id])).rejects.toThrow('찾지 못했어요')
    await expect(booking.cancel(mine.code, other.phone, [mine.id])).rejects.toThrow('찾지 못했어요')
    expect(await adminBooking.counts()).toMatchObject({ requested: 2, cancelled: 0 })
  })
  it('같은 날을 두 번 넣거나, 요일이 섞이거나, 아홉 주를 넘기면 받지 않는다', async () => {
    const weeks = weekly('big', '10:00', 8)
    await expect(booking.create(await request('big', '10:00', { weeks: [weeks[0], { ...weeks[0], start: 780 }] }))).rejects.toThrow('같은 날이 두 번')
    await expect(booking.create(await request('big', '10:00', { weeks: [weeks[0], { ...weeks[0], day: day(5) }] }))).rejects.toThrow('같은 요일만')
    await expect(booking.create(await request('big', '10:00', { weeks: [...weeks, { ...weeks[0], day: day(3 + 56) }] }))).rejects.toThrow('8주까지')
    await expect(booking.create({ ...(await request('big', '10:00')), weeks: [] })).rejects.toThrow('예약할 주를')
  })
  it('관리자는 몇 번째 주인지 보고, 함께 신청한 주를 한 번에 확정한다', async () => {
    const made = await booking.create(await request('big', '10:00', { weeks: weekly('big', '10:00', 4) }))
    await booking.cancel(made[0].code, made[0].phone, [made[1].id])
    expect((await adminBooking.find(made[2].id))!.series.map(({ id, status }) => [id, status])).toEqual(made.map(({ id }, index) => [id, index === 1 ? 'cancelled' : 'requested']))
    await adminBooking.confirmAll(made[0].code)
    expect(await adminBooking.counts()).toEqual({ requested: 0, confirmed: 3, cancelled: 1, done: 0 })
    await expect(adminBooking.confirmAll(made[0].code)).rejects.toThrow('확정할 신청이 없어요')
    // 한 주만 따로 이용 완료나 취소로 바꾼다.
    await adminBooking.setStatus(made[0].id, 'confirmed', 'done')
    expect((await booking.find(made[0].code, made[0].phone)).map(({ status }) => status)).toEqual(['done', 'cancelled', 'confirmed', 'confirmed'])
  })
})

describe('예약의 상태', () => {
  it('신청한 분은 예약번호와 전화번호가 모두 맞아야 보고, 이용을 마치기 전까지 취소한다', async () => {
    const mine = await book('big', '10:00')
    expect(await booking.find(mine.code.toLowerCase(), mine.phone.replaceAll('-', ''))).toMatchObject([{ id: mine.id }])
    expect(await booking.find(mine.code, '010-9999-9999')).toEqual([])
    await adminBooking.setStatus(mine.id, 'requested', 'confirmed')
    expect(await booking.cancel(mine.code, mine.phone, [mine.id])).toMatchObject([{ status: 'cancelled' }])
    await expect(booking.cancel(mine.code, mine.phone, [mine.id])).rejects.toThrow('이미 지났거나 취소한')
    const other = await book('small', '15:00')
    await adminBooking.setStatus(other.id, 'requested', 'confirmed')
    await adminBooking.setStatus(other.id, 'confirmed', 'done')
    await expect(booking.cancel(other.code, other.phone, [other.id])).rejects.toThrow('이미 지났거나 취소한')
  })
  it('취소하면 시각이 다시 열리고, 그 사이 찼으면 되살릴 수 없다', async () => {
    const first = await book('big', '10:00')
    await adminBooking.setStatus(first.id, 'requested', 'cancelled')
    expect(await takenSlots()).toHaveLength(0)
    const second = await book('big', '10:00', { minutes: 180 })
    await expect(adminBooking.setStatus(first.id, 'cancelled', 'requested')).rejects.toThrow('다른 예약이 들어온')
    await adminBooking.setStatus(second.id, 'requested', 'cancelled')
    await adminBooking.setStatus(first.id, 'cancelled', 'requested')
    expect(await takenSlots()).toHaveLength(15)
  })
  it('화면에서 보던 상태가 아니면 바꾸지 않는다', async () => {
    const mine = await book('big', '10:00')
    await adminBooking.setStatus(mine.id, 'requested', 'cancelled')
    await expect(adminBooking.setStatus(mine.id, 'requested', 'confirmed')).rejects.toThrow('그 사이 상태가')
    await expect(adminBooking.setStatus(mine.id, 'cancelled', 'done')).rejects.toThrow('이 상태로는')
  })
  it('신청한 분의 취소와 연습실의 확정이 동시에 와도 하나만 이긴다', async () => {
    const mine = await book('big', '10:00')
    await Promise.allSettled([booking.cancel(mine.code, mine.phone, [mine.id]), adminBooking.setStatus(mine.id, 'requested', 'confirmed')])
    const { status } = (await adminBooking.find(mine.id))!
    expect(await takenSlots()).toHaveLength(status === 'cancelled' ? 0 : 15)
  })
  it('목록에서 상태와 이름으로 찾고, 마친 예약만 완전히 지운다', async () => {
    const mine = await book('big', '10:00', { name: '김보름' })
    await book('small', '15:00')
    expect(await adminBooking.counts()).toEqual({ requested: 2, confirmed: 0, cancelled: 0, done: 0 })
    expect((await adminBooking.findAll({ status: null, search: '보름' }, all)).items).toMatchObject([{ id: mine.id, roomName: '큰방' }])
    expect((await adminBooking.findAll({ status: 'done', search: '' }, all)).total).toBe(0)
    await adminBooking.setNote(mine.id, '주차 두 대')
    await expect(adminBooking.remove(mine.id)).rejects.toThrow('마친 예약만')
    await adminBooking.setStatus(mine.id, 'requested', 'cancelled')
    await adminBooking.remove(mine.id)
    expect(await adminBooking.find(mine.id)).toBeNull()
  })
})

describe('관리자', () => {
  it('로그인하지 않으면 아무것도 읽거나 쓰지 못한다', async () => {
    const mine = await book('big', '10:00')
    const content = await adminStudio.find()
    const [room] = await adminRoom.findAll()
    for (const session of [null, { user: { id: 'x', role: 'user', banned: false } }, { user: { id: 'x', role: 'admin', banned: true } }]) {
      context.session = session
      for (const work of [
        () => adminBooking.findAll({ status: null, search: '' }, all),
        () => adminBooking.find(mine.id),
        () => adminBooking.counts(),
        () => adminBooking.setStatus(mine.id, 'requested', 'confirmed'),
        () => adminBooking.confirmAll(mine.code),
        () => adminBooking.setNote(mine.id, ''),
        () => adminBooking.remove(mine.id),
        () => adminCalendar.find(day(0), day(7)),
        () => adminCalendar.block({ roomId: room.id, days: [day(3)], from: 600, to: 660, reason: '' }),
        () => adminCalendar.unblock([room.id]),
        () => adminRoom.findAll(),
        () => adminRoom.save(room.id, room),
        () => adminRoom.reorder([room.id]),
        () => adminStudio.find(),
        () => adminStudio.save(content),
        () => adminMedia.prepare('image/webp'),
      ])
        await expect(work()).rejects.toThrow('관리자 로그인이 필요해요.')
    }
  })
  it('막은 시간은 예약되지 않고, 예약이 하나라도 섞이면 아무 날도 막지 않는다', async () => {
    const roomId = rooms.big.id
    await adminCalendar.block({ roomId, days: [day(3), day(4)], from: 720, to: 840, reason: '수리' })
    await expect(book('big', '12:30')).rejects.toThrow('예약이 마감됐습니다')
    // 막은 시간 앞에는 정리할 시간까지 있어야 한다.
    await expect(book('big', '10:00')).rejects.toThrow('예약이 마감됐습니다')
    await expect(book('big', '09:30')).resolves.toBeTruthy()
    await expect(book('small', '14:00')).resolves.toBeTruthy()
    await book('big', '15:00', { day: day(5) })
    await expect(adminCalendar.block({ roomId, days: [day(6), day(5)], from: 540, to: 1080, reason: '답사' })).rejects.toThrow('예약이 있거나')
    const [sheets] = (await adminCalendar.find(day(3), day(7))).rooms.filter(({ id }) => id === roomId)
    expect(sheets.days.map(({ blocks, rents }) => [blocks.map(({ from, to, reason }) => [from, to, reason]), rents.map(({ from, start, end, to, name }) => [from, start, end, to, name])])).toEqual([
      [[[720, 840, '수리']], [[560, 570, 690, 710, '김결']]], [[[720, 840, '수리']], []], [[], [[890, 900, 1020, 1040, '김결']]], [[], []],
    ])
    await adminCalendar.unblock([sheets.days[0].blocks[0].id])
    await expect(book('big', '12:00')).resolves.toBeTruthy()
    await expect(book('big', '12:00', { day: day(4) })).rejects.toThrow('예약이 마감됐습니다')
  })
  it('한 달을 하루 종일 막아도 저장하고, 그 주는 모두 찬 자리로 나온다', async () => {
    const days = Array.from({ length: 31 }, (_, index) => day(index + 1))
    for (const slug of ['big', 'small']) await adminCalendar.block({ roomId: rooms[slug].id, days, from: 540, to: 1080, reason: '공사' })
    const { studio: info, rooms: views } = await studio.find()
    const base = { room: views[0], weekday: weekday(day(3)), start: 600, minutes: 120, people: 4, weeks: 8 }
    expect(planSeries(info, views, await booking.calendar(), base).map(({ state }) => state)).toEqual(['taken', 'taken', 'taken', 'taken', 'taken', 'open', 'open', 'open'])
  })
  it('예약과 막기가 동시에 와도 한쪽만 된다', async () => {
    const input = await request('big', '10:00')
    const results = await Promise.allSettled([booking.create(input), adminCalendar.block({ roomId: rooms.big.id, days: [day(3)], from: 540, to: 1080, reason: '' })])
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
  })
  it('예약이 남은 날은 쉬는 날로 바꿀 수 없다', async () => {
    const mine = await book('big', '10:00')
    const close = () => editStudio(({ hours }) => ({ hours: { ...hours, closures: [{ day: day(3), name: '쉼' }] } }))
    await expect(close()).rejects.toThrow('예약이 있어요')
    const { id, ...input } = (await adminRoom.findAll())[0]
    const rest = { ...input, week: input.week.map((hour, index) => (index === weekday(day(3)) ? { ...hour, open: false } : hour)) }
    await expect(adminRoom.save(id, rest)).rejects.toThrow('예약이 있어요')
    await expect(adminRoom.save(id, { ...input, active: false })).rejects.toThrow('남은 예약')
    await adminBooking.setStatus(mine.id, 'requested', 'cancelled')
    await adminRoom.save(id, rest)
    await expect(close()).resolves.toBeUndefined()
  })
  it('방을 더하고 차례를 바꾸고 숨긴다. 올린 사진만 쓴다', async () => {
    const list = await adminRoom.findAll()
    const { id, ...small } = list.find(({ name }) => name === '작은방')!
    await adminRoom.reorder([id, ...list.filter((item) => item.id !== id).map((item) => item.id)])
    expect((await studio.find()).rooms[0].name).toBe('작은방')
    await adminRoom.save(null, { ...small, name: '새방' })
    expect((await studio.find()).rooms.at(-1)!.name).toBe('새방')
    await adminRoom.save(id, { ...small, active: false })
    expect((await studio.find()).rooms.map(({ name }) => name)).toEqual(['큰방', '새방'])
    await expect(book('small', '14:00')).rejects.toThrow('대관할 수 없는 연습실')
    const [photo] = small.photos
    await expect(adminRoom.save(id, { ...small, photos: [{ ...photo, url: 'https://other.invalid/a.webp' }] })).rejects.toThrow('올린 사진만')
  })
  it('연습실 정보와 예약 질문을 고치면 화면과 신청에 바로 쓴다', async () => {
    const content = await adminStudio.find()
    await adminStudio.save({
      studio: { ...content.studio, koreanName: '새 이름', booking: { ...content.studio.booking, months: 1, step: 60 } },
      questions: [{ ...content.questions[0], label: '뭘 연습하세요?' }, { id: null, label: '가져오는 짐', kind: 'text', options: [], required: false }],
    })
    const saved = await studio.find()
    expect(saved.studio.koreanName).toBe('새 이름')
    expect((await booking.calendar()).rooms[rooms.big.id].length).toBeLessThan(33)
    await expect(book('big', '10:30')).rejects.toThrow('시각을 다시')
    const made = await book('big', '10:00', { answers: { [saved.questions[0].id]: '춤', [saved.questions[1].id]: '접이식 거울' } })
    expect(made.answers).toEqual([{ label: '뭘 연습하세요?', value: '춤' }, { label: '가져오는 짐', value: '접이식 거울' }])
  })
})
