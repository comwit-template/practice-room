'use client'

import { clock, dayLabel, WEEKDAYS } from '@/lib/booking'
import { sampleSite } from '@/lib/site-mode'
import { won } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { SeriesTotal } from '@/services/app/_components'
import { NextButton, type BarProps } from './next-bar'
import type { Draft } from './use-draft'

/** 넓은 화면의 옆칸. 한 주를 빼거나 바꾸면 총액이 바로 바뀐다. */
export function Summary(props: BarProps) {
  const { room, weekday, start, minutes, people, price } = props.draft
  return (
    <aside aria-label="고른 예약" className="hidden self-start pt-6 lg:sticky lg:top-20 lg:block">
      <p className="wide text-[1.5rem] leading-none tracking-[-0.02em] text-primary">{room.name}</p>
      <p className="mt-2.5 text-body font-medium tabular-nums">매주 {WEEKDAYS[weekday]}요일 {start === null ? '' : `${clock(start)} – ${clock(start + minutes)}`}, {people}명</p>
      <WeekRows draft={props.draft} className="mt-4" />
      <SeriesTotal {...price} />
      <div className="mt-5"><NextButton {...props} /></div>
      {props.step === 'confirm' ? <SampleNote className="mt-3" /> : null}
    </aside>
  )
}

/** 연결하기 전에만 신청 단추 곁에 나온다. 다른 화면에는 견본이라는 말을 적지 않는다. */
export function SampleNote({ className }: { className?: string }) {
  return sampleSite ? <p className={cn('text-label text-pretty text-muted-foreground', className)}>체험 내역은 이 브라우저에만 저장합니다. 연습실로 신청을 보내지 않으며 실제 예약이나 결제는 없습니다.</p> : null
}

/** 예약에 들어가는 주를 날짜와 값으로 적는다. 바꾼 주에는 달라진 방과 시각을 붙인다. */
export function WeekRows({ draft, className }: { draft: Draft; className?: string }) {
  const { picked, price, base } = draft
  return (
    <ul className={cn('border-t border-foreground', className)}>
      {picked.map(({ day, room, start, state }, index) => (
        <li key={day} className="flex items-baseline justify-between gap-3 border-b border-border py-2 text-label tabular-nums">
          <span className="min-w-0">{dayLabel(day)}{state === 'moved' && base ? <span className="ml-2 font-medium text-primary">{[room.id === base.room.id ? '' : room.name, start === base.start ? '' : clock(start)].filter(Boolean).join(' ')}</span> : null}</span>
          <span className="shrink-0">{won(price.weeks[index].lines[0].amount)}</span>
        </li>
      ))}
    </ul>
  )
}
