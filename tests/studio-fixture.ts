import { sampleData } from '@/lib/sample-studio'

/** 예약 규칙 테스트가 쓰는 연습실. 견본을 우리 연습실로 바꿔도 규칙 테스트는 그대로 돈다. */
const at = (hour: number) => hour * 60
type RoomItem = (typeof sampleData.rooms)[number]
const room = (slug: string, name: string, change: Partial<RoomItem>, from: number, to: number): RoomItem => ({
  ...sampleData.rooms[0],
  slug,
  name,
  ...change,
  maxMinutes: 480,
  week: Array.from({ length: 7 }, () => ({ open: true, opensAt: at(from), closesAt: at(to) })),
  active: true,
})
/**
 * 날마다 9시부터 18시까지. 큰방은 두 시간부터 종일, 작은방은 한 시간부터 오후에만 연다.
 * 예약 앞에 10분 준비하고 뒤에 20분 정리한다.
 */
export const studioFixture: typeof sampleData = {
  studio: {
    ...sampleData.studio,
    series: { discounts: [{ weeks: 4, percent: 5 }, { weeks: 8, percent: 10 }], payment: '확정한 뒤 입금' },
    hours: { week: Array.from({ length: 7 }, () => ({ open: true, opensAt: at(9), closesAt: at(18) })), closures: [] },
    booking: { step: 30, unit: 60, before: 10, after: 20, lead: 60, months: 3 },
  },
  rooms: [
    room('big', '큰방', { price: 60000, weekendPrice: 80000, maxPeople: 10, minMinutes: 120 }, 9, 18),
    room('small', '작은방', { price: 30000, weekendPrice: 30000, maxPeople: 4, minMinutes: 60 }, 14, 18),
  ],
  questions: [
    { id: 'kind', label: '무엇을 연습하세요?', kind: 'choice', options: ['춤', '연기'], required: true },
    { id: 'load', label: '큰 짐', kind: 'text', options: [], required: false },
  ],
}
