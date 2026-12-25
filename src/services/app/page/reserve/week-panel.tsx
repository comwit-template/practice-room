'use client'

import { clock, dayLabel } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { hourPrice, won, type Swap } from '@/lib/studio'
import { cn } from '@/lib/utils'
import type { Draft } from './use-draft'

const choice = 'h-12 shrink-0 px-4 text-body tabular-nums'

/** 자리 바로 아래. 아무 자리도 누르지 않았으면 찬 주를 알려 주고, 누르면 그 주만 빼거나 바꾼다. */
export function WeekPanel({ draft }: { draft: Draft }) {
  const { spot, taken, spots, fill } = draft
  if (!spots) return <div className="h-26" aria-hidden="true" />
  if (spot) return <OneWeek key={spot.day} draft={draft} />
  return (
    <div aria-live="polite" className="flex min-h-26 flex-wrap items-center justify-between gap-x-8 gap-y-3 py-5">
      {taken.length ? (
        <>
          <p className="text-body text-pretty"><strong className="font-semibold">{taken.map(({ day }) => dayLabel(day)).join(', ')}</strong>은 이미 찼어요.<span className="block text-label text-muted-foreground">자리를 누르면 그 주만 바꾸거나 뺄 수 있어요.</span></p>
          <Button type="button" variant="outline" className="h-12 bg-card px-5 max-sm:w-full" onClick={fill}>찬 주 모두 가까운 것으로</Button>
        </>
      ) : (
        <p className="text-body text-pretty">{spots.some(({ state }) => state === 'open' || state === 'moved') ? '고른 주가 모두 비어 있어요.' : '예약할 주를 골라 주세요.'}<span className="block text-label text-muted-foreground">자리를 누르면 그 주만 바꾸거나 뺄 수 있어요.</span></p>
      )}
    </div>
  )
}

function OneWeek({ draft }: { draft: Draft }) {
  const { swaps, base, swap, go } = draft
  const { index, day, state, room, start } = draft.spot!
  const at = `${clock(start)} – ${clock(start + draft.minutes)}`
  const says = {
    open: `${room.name}, ${at}`,
    moved: `${room.name}, ${at}로 바꿨어요.`,
    taken: `${room.name}, ${at}에 다른 예약이 있어요.`,
    closed: '연습실이 쉬는 날이라 이 주는 빠져요.',
    out: '이 주는 예약하지 않아요.',
  }[state]
  const on = (one: Swap) => state === 'moved' && one.room.id === room.id && one.start === start
  const put = (one: Swap) => swap(day, { room: one.room.slug, start: one.start })
  const beyond = index >= draft.weeks
  return (
    <div className="rise border-b border-border py-5" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <div>
          <h2 className="text-title-md font-semibold">{index + 1}주째, {dayLabel(day)}</h2>
          <p className={cn('mt-0.5 text-body text-pretty tabular-nums', state === 'taken' ? 'text-destructive' : 'text-soft-foreground')}>{says}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {state === 'moved' ? <Button type="button" variant="outline" className="h-11 bg-card px-4" onClick={() => swap(day, null)}>바꾸기 전으로</Button> : null}
          {state === 'out' ? (
            <Button type="button" variant="outline" className="h-11 bg-card px-4" onClick={() => (beyond ? go({ weeks: index + 1 }) : swap(day, null))}>{beyond ? `${index + 1}주까지 늘리기` : '이 주도 넣기'}</Button>
          ) : state === 'closed' ? null : (
            <Button type="button" variant="outline" className="h-11 bg-card px-4" onClick={() => swap(day, 'out')}>이 주는 빼기</Button>
          )}
          <Button type="button" variant="ghost" className="h-11 px-4" onClick={() => go({ week: null })}>닫기</Button>
        </div>
      </div>
      {swaps && base && state !== 'closed' && state !== 'out' ? (
        <div className="mt-5 grid gap-5 md:grid-cols-2 md:gap-8">
          <div>
            <h3 className="text-label font-semibold">같은 방, 가까운 시각</h3>
            {swaps.times.length ? (
              <div className="mt-2 grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap">
                {swaps.times.map((one) => (
                  <Button key={one.start} type="button" variant={on(one) ? 'default' : 'outline'} aria-pressed={on(one)} className={cn(choice, 'max-sm:px-0', !on(one) && 'bg-card')} onClick={() => put(one)}>{clock(one.start)}</Button>
                ))}
              </div>
            ) : <p className="mt-2 text-label text-muted-foreground">이날은 {base.room.name}에 남은 시각이 없어요.</p>}
          </div>
          <div>
            <h3 className="text-label font-semibold">같은 시각, 다른 방</h3>
            {swaps.rooms.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {swaps.rooms.map((one) => (
                  <Button key={one.room.id} type="button" variant={on(one) ? 'default' : 'outline'} aria-pressed={on(one)} className={cn(choice, 'gap-2.5', !on(one) && 'bg-card')} onClick={() => put(one)}>
                    <span className="wide text-[0.8125rem]">{one.room.name}</span>
                    <span className="text-label font-normal opacity-75">한 시간 {won(hourPrice(one.room, day))}</span>
                  </Button>
                ))}
              </div>
            ) : <p className="mt-2 text-label text-muted-foreground">이 시각에 {draft.people}명이 들어갈 다른 방이 없어요.</p>}
          </div>
        </div>
      ) : null}
    </div>
  )
}
