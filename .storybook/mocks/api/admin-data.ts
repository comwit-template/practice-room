import { addDays, daysFrom, joinSlots, kstNow, occupiedSpan, weekday, workSpans, type Day, type Minute } from '../../../src/lib/booking'
import { percentFor, quoteWeek, weekRates, type BookingStatus } from '../../../src/lib/studio'
import { sampleData, sampleRents } from '../../../src/lib/sample-studio'
import type { AdminBooking } from '../../../src/services/admin/api/booking'
import type { AdminSheet } from '../../../src/services/admin/api/calendar'
import type { AdminStudioAPI } from '../../../src/services/admin/api/studio'
import type { AdminRoom } from '../../../src/services/admin/api/room'

type StudioContent = Awaited<ReturnType<AdminStudioAPI['find']>>
type Block = { id: string; roomId: string; day: Day; from: Minute; to: Minute; reason: string }

const TEAMS = ['김서윤', '팀 여백', '이도현', '박하린', '극단 물결', '정우진', '한지안', '팀 한박자', '윤가온', '강다온', '임세아', '무용반 결']
const MEMOS = ['바를 가운데로 옮겨 두어도 될까요?', '', '', '첫 주에는 10분 일찍 도착해요.', '', '']
const KINDS = ['춤', '연기', '무용', '뮤지컬']

/** 견본 예약 현황에 이름을 붙인 관리자 화면. 같은 방, 요일, 시각은 한 팀이 여러 주를 이어서 쓴 것으로 묶는다. */
function make() {
  const now = kstNow()
  const rooms: AdminRoom[] = sampleData.rooms.map(({ slug, ...room }) => ({ ...structuredClone(room), id: slug }))
  const { series, hours } = sampleData.studio
  const groups = new Map<string, { room: AdminRoom; day: Day; start: Minute; minutes: number }[]>()
  rooms.forEach((room, index) => {
    for (const day of daysFrom(addDays(now.day, -10), addDays(now.day, 60)))
      for (const { start, minutes } of sampleRents(index, day, workSpans(hours, weekRates(room), day))) {
        const key = [room.id, weekday(day), start, minutes].join()
        groups.set(key, [...(groups.get(key) ?? []), { room, day, start, minutes }])
      }
  })
  // 막 들어온 여덟 주 신청. 견본 예약이 없는 목요일 다섯 시다.
  const thursday = addDays(now.day, ((4 - weekday(now.day) + 7) % 7) || 7)
  const fresh = Array.from({ length: 8 }, (_, index) => ({ room: rooms[1], day: addDays(thursday, index * 7), start: 1020, minutes: 60 }))
  const bookings: AdminBooking[] = [fresh, ...groups.values()].flatMap((weeks, team) => {
    const rows = weeks.map(({ room, day, start, minutes }, index): AdminBooking => {
      const passed = day < now.day || (day === now.day && start + minutes < now.minute)
      const status: BookingStatus = passed ? 'done' : team % 5 === 0 ? 'requested' : 'confirmed'
      return {
        id: `b${team}-${index}`, code: `M${String((team % 90) + 10)}K-SPT${2 + (team % 8)}`, roomId: room.id, roomName: room.name, day, start, minutes,
        people: Math.min(room.maxPeople, 2 + (team % 9)), ...quoteWeek({ room, day }, minutes, percentFor(series.discounts, weeks.length)),
        name: TEAMS[team % TEAMS.length], phone: '010-0000-0000', memo: MEMOS[team % MEMOS.length], answers: [{ label: '무엇을 연습하세요?', value: KINDS[team % KINDS.length] }],
        status, note: '', series: [], createdLabel: `${addDays(weeks[0].day < now.day ? weeks[0].day : now.day, -1 - (team % 3)).replaceAll('-', '. ')}. 14:2${team % 10}`,
      }
    })
    return rows
  })
  const studio: StudioContent = structuredClone({ studio: sampleData.studio, questions: sampleData.questions })
  return { now, rooms, blocks: [] as Block[], bookings, studio }
}

/** 함께 신청한 주를 지금 상태로 붙인다. */
export const withSeries = (item: AdminBooking): AdminBooking => ({
  ...item,
  series: data.bookings.filter(({ code, phone }) => code === item.code && phone === item.phone).map(({ id, day, start, minutes, roomName, status }) => ({ id, day, start, minutes, roomName, status })),
})

/** 이야기마다 새로 만드는 관리자 자료. 화면에서 고치면 여기 남는다. */
export let data = make()
export const resetData = () => {
  data = make()
}

export function sheetOf(room: AdminRoom, day: Day): AdminSheet {
  const { hours, booking } = data.studio.studio
  const rents = data.bookings
    .filter((item) => item.roomId === room.id && item.day === day && item.status !== 'cancelled')
    .map(({ id, start, minutes, name, status, people }) => {
      const [from, to] = occupiedSpan(start, minutes, booking)
      return { id, from, to, start, end: start + minutes, name, status, people }
    })
  const blocks = data.blocks.filter((item) => item.roomId === room.id && item.day === day).map(({ id, from, to, reason }) => ({ id, from, to, reason }))
  const slots = [...rents, ...blocks].flatMap(({ from, to }) => Array.from({ length: (to - from) / 10 }, (_, index) => from + index * 10))
  return { day, windows: workSpans(hours, weekRates(room), day), busy: joinSlots(slots), rents, blocks }
}
