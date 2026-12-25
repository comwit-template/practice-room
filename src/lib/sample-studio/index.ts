import { bookableUntil, daysFrom, formatPhone, joinSlots, kstNow, momentOf, occupiedSpan, slotsOf, timeOf, workSpans, type DaySheet, type Rate } from '@/lib/booking'
import {
  bookingCode, bookingSchema, canCancel, checkBooking, readAnswers, readCode, weekRates, type Booking, type RentCalendar, type Room,
} from '@/lib/studio'
import { kstDateTime } from '@/lib/kst'
import type { BookingAPI } from '@/services/app/api/booking'
import type { StudioAPI } from '@/services/app/api/studio'
import { studio, rooms as items, questions } from './items'
import { keepBookings, keptBookings } from './kept'
import { sampleRents } from './occupancy'

const rooms: Room[] = items.filter(({ active }) => active).map(({ active: _active, ...room }) => ({ ...room, id: room.slug }))

/** 테스트, 스토리, `pnpm seed:studio` 가 함께 쓰는 견본 내용 */
export const sampleData = { studio, rooms: items, questions }

export const sampleStudioApi: StudioAPI = {
  find: async () => structuredClone({ studio, rooms, questions }),
}

/** 예약이 차지하는 칸. 준비와 정리 시간까지 넣는다. */
const spanOf = (start: number, minutes: number) => {
  const [from, to] = occupiedSpan(start, minutes, studio.booking)
  return slotsOf('time', momentOf('2000-01-01', from), momentOf('2000-01-01', to)).map((slot) => timeOf(slot))
}

export function sampleCalendar(at = new Date()): RentCalendar {
  const now = kstNow(at)
  const days = daysFrom(now.day, bookableUntil(now.day, studio.booking.months))
  const mine = keptBookings().filter(({ status }) => status !== 'cancelled')
  const sheets = (room: Room, index: number, rates: Rate[]): DaySheet[] =>
    days.map((day) => {
      const windows = workSpans(studio.hours, rates, day)
      const slots = [...sampleRents(index, day, windows), ...mine.filter((booking) => booking.roomId === room.id && booking.day === day)]
        .flatMap(({ start, minutes }) => spanOf(start, minutes))
      return { day, windows, busy: joinSlots([...new Set(slots)]) }
    })
  return { now, rooms: Object.fromEntries(rooms.map((room, index) => [room.id, sheets(room, index, weekRates(room))])) }
}

const seriesOf = (code: string, phone: string): Booking[] =>
  keptBookings()
    .filter((booking) => booking.code === readCode(code) && booking.phone === formatPhone(phone))
    .sort((a, b) => a.day.localeCompare(b.day))

/** 실제 API 와 같은 모양의 견본 예약. 규칙과 총액은 서버와 같은 함수로 본다. */
export const sampleBooking: BookingAPI = {
  calendar: async () => sampleCalendar(),
  async create(input) {
    const parsed = bookingSchema.safeParse(input)
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? '입력한 내용을 확인해 주세요.')
    const { weeks: _weeks, total: _total, answers, agreed: _agreed, minutes, people, ...person } = parsed.data
    const calendar = sampleCalendar()
    const checked = checkBooking({ studio, rooms, now: calendar.now, sheetOn: (id, day) => calendar.rooms[id]?.find((sheet) => sheet.day === day) }, parsed.data)
    if ('error' in checked) throw new Error(checked.error)
    const read = readAnswers(questions, answers)
    if ('error' in read) throw new Error(read.error)
    const code = bookingCode()
    const made = checked.weeks.map(({ room, day, start, quote }): Booking => ({
      ...person, ...quote, id: `${code}-${day}`, code, roomId: room.id, roomName: room.name, day, start, minutes, people,
      answers: read.answers, status: 'requested', createdLabel: kstDateTime(new Date()).slice(0, -3),
    }))
    keepBookings([...made, ...keptBookings()])
    return made
  },
  find: async (code, phone) => seriesOf(code, phone),
  async cancel(code, phone, ids) {
    const now = kstNow()
    const picked = seriesOf(code, phone).filter(({ id }) => ids.includes(id))
    if (!picked.length) throw new Error('예약을 찾지 못했어요.')
    if (!picked.every((booking) => canCancel(booking, now))) throw new Error('이미 지났거나 취소한 주가 있어요. 화면을 새로 열어 주세요.')
    keepBookings(keptBookings().map((booking) => (picked.some(({ id }) => id === booking.id) ? { ...booking, status: 'cancelled' } : booking)))
    return seriesOf(code, phone)
  },
}

export { keptBookings } from './kept'
export { sampleRents } from './occupancy'
