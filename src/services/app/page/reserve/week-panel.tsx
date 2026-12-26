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
          <p className="text-body text-pretty"><strong className="font-semibold">{taken.map(({ day }) => dayLabel(day)).join(', ')}</strong> · 선택한 시간 마감<span className="block text-label text-muted-foreground">날짜별로 시간이나 방을 바꾸거나 해당 주를 제외할 수 있습니다.</span></p>
          <Button type="button" variant="outline" className="min-h-12 bg-card px-3 whitespace-normal max-sm:w-full" onClick={fill}>마감된 주만 다른 시간이나 방으로 자동 변경</Button>
        </>
      ) : (
        <p className="text-body text-pretty">{spots.some(({ state }) => state === 'open' || state === 'moved') ? '선택한 일정으로 신청할 수 있습니다.' : '예약 가능한 날짜를 선택해 주세요.'}<span className="block text-label text-muted-foreground">날짜별로 시간이나 방을 바꾸거나 해당 주를 제외할 수 있습니다.</span></p>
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
    moved: `${room.name}, ${at}로 변경`,
    taken: `${room.name}, ${at} 마감`,
    closed: '휴무일은 신청 일정에서 제외합니다.',
    out: '신청 일정에서 제외한 주입니다.',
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
          {state === 'moved' ? <Button type="button" variant="outline" className="h-11 bg-card px-4" onClick={() => swap(day, null)}>변경 취소</Button> : null}
          {state === 'out' ? (
            <Button type="button" variant="outline" className="h-11 bg-card px-4" onClick={() => (beyond ? go({ weeks: index + 1 }) : swap(day, null))}>{beyond ? `${index + 1}주까지 늘리기` : '이 주 다시 선택'}</Button>
          ) : state === 'closed' ? null : (
            <Button type="button" variant="outline" className="h-11 bg-card px-4" onClick={() => swap(day, 'out')}>이 주 제외</Button>
          )}
          <Button type="button" variant="ghost" className="h-11 px-4" onClick={() => go({ week: null })}>닫기</Button>
        </div>
      </div>
      {swaps && base && state !== 'closed' && state !== 'out' ? (
        <div className="mt-5 grid gap-5 md:grid-cols-2 md:gap-8">
          <div>
            <h3 className="text-label font-semibold">같은 방, 다른 시작 시간</h3>
            {swaps.times.length ? (
              <div className="mt-2 grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap">
                {swaps.times.map((one) => (
                  <Button key={one.start} type="button" variant={on(one) ? 'default' : 'outline'} aria-pressed={on(one)} className={cn(choice, 'max-sm:px-0', !on(one) && 'bg-card')} onClick={() => put(one)}>{clock(one.start)}</Button>
                ))}
              </div>
            ) : <p className="mt-2 text-label text-muted-foreground">이날은 {base.room.name}에 예약 가능한 다른 시간이 없습니다.</p>}
          </div>
          <div>
            <h3 className="text-label font-semibold">같은 시간, 다른 방</h3>
            {swaps.rooms.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {swaps.rooms.map((one) => (
                  <Button key={one.room.id} type="button" variant={on(one) ? 'default' : 'outline'} aria-pressed={on(one)} className={cn(choice, 'gap-2.5', !on(one) && 'bg-card')} onClick={() => put(one)}>
                    <span className="wide text-[0.8125rem]">{one.room.name}</span>
                    <span className="text-label font-normal opacity-75">시간당 {won(hourPrice(one.room, day))}</span>
                  </Button>
                ))}
              </div>
            ) : <p className="mt-2 text-label text-muted-foreground">이 시간에는 {draft.people}명이 이용할 수 있는 다른 방이 없습니다.</p>}
          </div>
        </div>
      ) : null}
    </div>
  )
}
