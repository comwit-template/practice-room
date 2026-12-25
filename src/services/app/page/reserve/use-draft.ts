'use client'

import { useSearchParams } from 'next/navigation'
import { isDay, type Day, type Minute } from '@/lib/booking'
import { changesParam, fillTaken, readChanges, swapsFor, type Change, type Changes, type RentCalendar, type StudioView } from '@/lib/studio'
import { usePlan } from '@/services/app/_components'

export const STEPS = ['weeks', 'person', 'confirm'] as const
export type Step = (typeof STEPS)[number]
export const STEP_NAMES: Record<Step, string> = { weeks: '시간', person: '예약자', confirm: '확인' }

type Query = { room?: string; weekday?: number; at?: Minute; len?: number; people?: number; weeks?: number; swap?: string | null; week?: Day | null; step?: Step }
const numberOf = (value: string | null) => (value !== null && /^\d{1,4}$/.test(value) ? Number(value) : null)

/**
 * 고르는 중인 예약을 주소에 둔다. 뒤로 가기가 앞 단계로 가고, 새로 고쳐도 고른 것이 남는다.
 * 이름과 전화번호 같은 개인정보는 주소에 넣지 않는다.
 */
export function useDraft({ studio, rooms }: StudioView, calendar: RentCalendar | null) {
  const params = useSearchParams()
  const changes = readChanges(params.get('swap'))
  const plan = usePlan({ studio, rooms }, calendar, {
    room: params.get('room'),
    weekday: numberOf(params.get('weekday')),
    start: numberOf(params.get('at')),
    minutes: numberOf(params.get('len')),
    people: numberOf(params.get('people')),
    weeks: numberOf(params.get('weeks')),
    changes,
  })
  const asked = params.get('week')
  /** 눌러서 펼친 주 */
  const spot = asked && isDay(asked) ? (plan.spots?.find(({ day }) => day === asked) ?? null) : null
  const swaps = calendar && plan.base && spot ? swapsFor(studio, rooms, calendar, plan.base, spot.day) : null
  const taken = plan.spots?.filter(({ state }) => state === 'taken') ?? []

  const reachable = plan.picked.length ? STEPS.length - 1 : 0
  const step = STEPS[Math.min(Math.max(0, STEPS.indexOf((params.get('step') ?? 'weeks') as Step)), reachable)]

  function go(change: Query, how: 'push' | 'replace' = 'replace') {
    const query = new URLSearchParams(window.location.search)
    // 방이나 요일, 시각을 바꾸면 먼저 바꿔 둔 주는 뜻이 달라진다. 뺀 주만 남긴다.
    if (change.swap === undefined && (['room', 'weekday', 'at'] as const).some((key) => change[key] !== undefined))
      change = { week: null, ...change, swap: changesParam(Object.fromEntries(Object.entries(changes).filter(([, one]) => one === 'out'))) || null }
    for (const [key, value] of Object.entries(change)) {
      if (value === null || value === undefined) query.delete(key)
      else query.set(key, String(value))
    }
    window.history[how === 'push' ? 'pushState' : 'replaceState'](null, '', `?${query}`)
    if (how === 'push') window.scrollTo({ top: 0 })
  }
  const put = (next: Changes) => go({ swap: changesParam(next) || null })
  /** 한 주만 바꾼다. null 이면 처음 고른 시간으로 되돌린다. */
  function swap(day: Day, change: Change | null) {
    const { [day]: _before, ...rest } = changes
    put(change ? { ...rest, [day]: change } : rest)
  }
  /** 찬 주를 모두 가장 가까운 것으로 바꾼다. */
  function fill() {
    if (calendar && plan.base && plan.spots) put({ ...changes, ...fillTaken(studio, rooms, calendar, plan.base, plan.spots) })
  }
  return { ...plan, changes, spot, swaps, taken, step, go, swap, fill }
}
export type Draft = ReturnType<typeof useDraft>
