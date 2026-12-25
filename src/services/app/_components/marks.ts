import { clock, dayLabel, type Day } from '@/lib/booking'
import type { Booking, Spot, SpotState } from '@/lib/studio'

/** 자리 표시 하나. note 는 날짜 아래에 적는 짧은 말이고 say 는 화면을 읽어 주는 말이다. */
export type Mark = { day: Day; state: SpotState; note: string; say: string }

const SAY: Record<SpotState, string> = { open: '비어 있음', moved: '바꿈', taken: '이미 참', closed: '쉬는 날', out: '예약하지 않음' }

/** 고르는 중인 여덟 주. 바꾼 주에는 달라진 것만 적는다. */
export function spotMarks(spots: Spot[], base: { room: { id: string }; start: number }): Mark[] {
  return spots.map(({ day, state, room, start }, index) => {
    const changed = [room.id === base.room.id ? '' : room.name, start === base.start ? '' : clock(start)].filter(Boolean).join(' ')
    const note = { open: '', moved: changed, taken: '찼어요', closed: '쉬는 날', out: '뺐어요' }[state]
    return { day, state, note, say: `${index + 1}주째 ${dayLabel(day)}, ${SAY[state]}${state === 'moved' ? ` ${changed}` : ''}` }
  })
}

/** 이미 신청한 주. 취소한 주는 테이프를 떼어 낸 자리로 보인다. 처음 신청한 것과 다르게 고른 주는 분홍이다. */
export function bookingMarks(weeks: Booking[]): Mark[] {
  const common = <T,>(list: T[]) => [...Map.groupBy(list, (one) => one)].sort(([, a], [, b]) => b.length - a.length)[0]?.[0]
  const [room, start] = [common(weeks.map(({ roomName }) => roomName)), common(weeks.map((week) => week.start))]
  return weeks.map(({ day, status, roomName, start: at }, index) => {
    const changed = [roomName === room ? '' : roomName, at === start ? '' : clock(at)].filter(Boolean).join(' ')
    const state: SpotState = status === 'cancelled' ? 'out' : changed ? 'moved' : 'open'
    return { day, state, note: state === 'out' ? '취소' : changed, say: `${index + 1}주째 ${dayLabel(day)}, ${state === 'out' ? '취소함' : clock(at)}` }
  })
}
