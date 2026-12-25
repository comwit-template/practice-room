import { daysFrom } from './day'

/** 예약을 세는 단위. night 는 밤(숙소), time 은 시각(대여·관리·수업). */
export type BookingUnit = 'night' | 'time'

const STEP = 10
const MINUTE = 60_000

/**
 * 예약 하나가 차지하는 칸. 밤 단위는 하룻밤이 한 칸, 시간 단위는 10분이 한 칸이다.
 * 끝은 들어가지 않으므로 나가는 날(시각)에 다음 예약이 바로 시작할 수 있다.
 * DB 의 `resource_slots` 는 (자원, 칸)이 하나뿐이라 같은 칸을 두 번 예약할 수 없다.
 *
 *   slotsOf('night', '2026-12-24', '2026-12-26')              → 24일 밤, 25일 밤
 *   slotsOf('time', '2026-12-24T10:00', '2026-12-24T10:30')   → 10:00, 10:10, 10:20
 */
export function slotsOf(unit: BookingUnit, startsAt: string, endsAt: string): string[] {
  if (unit === 'night') return daysFrom(startsAt, endsAt)
  const [start, end] = [startsAt, endsAt].map((at) => Date.parse(`${at}:00Z`))
  if (start % (STEP * MINUTE) || end % (STEP * MINUTE)) throw new Error('시각은 10분 단위로 넣어 주세요.')
  const count = Math.max(0, (end - start) / (STEP * MINUTE))
  return Array.from({ length: count }, (_, index) =>
    new Date(start + index * STEP * MINUTE).toISOString().slice(0, 16),
  )
}
