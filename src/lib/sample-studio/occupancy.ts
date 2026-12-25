import { addDays, daysBetween, weekday, type Day, type Minute, type Span } from '@/lib/booking'

/**
 * 견본 예약 현황. 정해 둔 날짜가 아니라 날짜로 계산한 무늬라서 언제 열어도 빈 주와 찬 주가 섞여 있고,
 * 같은 날은 내일 다시 봐도 같은 모습이다. 무늬가 여덟 주마다 되풀이하므로, 어느 요일을 골라도
 * 저녁 7시는 여덟 주 가운데 두 주가 차 있다. 그 두 주에도 같은 시각에 빈 방이 있다.
 */
const MONDAY = '2024-01-01'
const hours = (from: number, to: number): Span => [from * 60, to * 60]

export type SampleRent = { start: Minute; minutes: number }

/** 방 하나의 하루에 잡힌 견본 예약. 여는 시간을 벗어나는 것은 뺀다. */
export function sampleRents(roomIndex: number, day: Day, windows: Span[]): SampleRent[] {
  const on = weekday(day)
  const week = daysBetween(MONDAY, addDays(day, -((on + 6) % 7))) / 7
  const turn = (shift: number) => (((week + shift) % 8) + 8) % 8
  const [night, noon, morning] = [turn(roomIndex * 2 + on * 3), turn(roomIndex * 3 + on), turn(roomIndex + on * 2)]
  const spans = [
    morning === 2 && hours(10, 12),
    morning === 5 && hours(10, 11.5),
    noon < 2 && hours(13, 15),
    noon === 4 && hours(14, 17),
    night === 0 && hours(19, 21),
    night === 3 && hours(18, 22),
  ].filter((span) => span !== false)
  return spans.filter(([from, to]) => windows.some(([opens, closes]) => opens <= from && to <= closes)).map(([from, to]) => ({ start: from, minutes: to - from }))
}
