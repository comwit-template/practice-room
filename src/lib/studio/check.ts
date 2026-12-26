import { dayLabel, startProblem, type Day, type DaySheet, type Now } from '@/lib/booking'
import { orderProblem, quoteSeries } from './price'
import type { Booking, BookingInput, Quote, Room, Studio } from './types'

export type CheckedWeek = { room: Room; day: Day; start: number; quote: Quote }

/** 찬 주의 날짜만 모아 알려 준다. 나머지 주는 고른 그대로 둔다. */
export const takenMessage = (days: Day[]): string => `${days.map(dayLabel).join(', ')} 예약이 마감됐습니다. 해당 주의 시간이나 방을 다시 선택해 주세요.`

/**
 * 신청한 주를 하나도 빠뜨리지 않고 다시 본다. 견본과 서버가 함께 쓴다.
 * 한 주라도 받을 수 없으면 까닭을 주고, 모두 되면 주마다의 값을 준다. 총액은 화면이 보낸 값을 믿지 않고 견주기만 한다.
 */
export function checkBooking(
  { studio, rooms, sheetOn, now }: { studio: Studio; rooms: Room[]; sheetOn(roomId: string, day: Day): DaySheet | undefined; now: Now },
  { weeks, minutes, people, total }: Pick<BookingInput, 'weeks' | 'minutes' | 'people' | 'total'>,
): { error: string } | { weeks: CheckedWeek[] } {
  const picked: { room: Room; day: Day; start: number }[] = []
  const taken: Day[] = []
  for (const { roomId, day, start } of weeks) {
    const room = rooms.find(({ id }) => id === roomId)
    if (!room) return { error: '대관할 수 없는 연습실이 있습니다. 다른 방을 선택해 주세요.' }
    const wrong = orderProblem(room, studio.booking.unit, { minutes, people })
    if (wrong) return { error: wrong }
    const problem = startProblem(sheetOn(roomId, day), start, minutes, studio.booking, now)
    if (problem?.startsWith('방금 찬')) taken.push(day)
    else if (problem) return { error: `${dayLabel(day)}: ${problem}` }
    picked.push({ room, day, start })
  }
  if (taken.length) return { error: takenMessage(taken) }
  const price = quoteSeries(picked, minutes, studio.series.discounts)
  if (price.total !== total) return { error: '요금이 변경됐습니다. 새로고침 후 총액을 다시 확인해 주세요.' }
  return { weeks: picked.map((week, index) => ({ ...week, quote: price.weeks[index] })) }
}

/** 손님이 스스로 취소할 수 있는 주. 아직 시작하지 않은 신청과 확정만 된다. */
export const canCancel = ({ status, day, start }: Pick<Booking, 'status' | 'day' | 'start'>, now: Now): boolean =>
  (status === 'requested' || status === 'confirmed') && (day > now.day || (day === now.day && start > now.minute))
