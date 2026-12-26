'use client'

import { clock, lengthLabel, WEEKDAYS } from '@/lib/booking'
import { hourPrice, WEEKS, won, type Room, type Studio } from '@/lib/studio'
import { Button } from '@/lib/components/ui/button'
import { Skeleton } from '@/lib/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { container, FloorBoard, FloorMarks, pageTitle, PayRules, Photo, spotMarks, StartPicker, Stepper, WeekdayPicker } from '@/services/app/_components'
import type { Draft } from './use-draft'
import { WeekPanel } from './week-panel'

/** 자리 여덟 개. 누르면 바로 아래에 그 주만 바꾸는 칸이 열린다. */
export function Board({ draft }: { draft: Draft }) {
  const { room, weekday, start, minutes, spots, base, spot, go } = draft
  return (
    <FloorBoard>
      <div className={cn(container, 'pt-5 pb-3 max-md:px-3 md:pt-8 md:pb-6')}>
        <h1 className={cn(pageTitle, 'max-md:px-2 max-md:text-[1.375rem]')}>{start === null ? '매주 같은 시간' : `매주 ${WEEKDAYS[weekday]}요일 ${clock(start)} – ${clock(start + minutes)}`}</h1>
        <p className="mt-1 text-label opacity-85 max-md:px-2 md:text-body">{room.name}, {lengthLabel(minutes)}</p>
        <FloorMarks
          marks={spots && base ? spotMarks(spots, base) : null}
          selected={spot?.day ?? null}
          onPick={(index) => go({ week: spots![index].day === spot?.day ? null : spots![index].day })}
          className="mt-4 gap-y-1 md:mt-7"
          itemClassName="pt-2 pb-1 md:pt-3 md:pb-2"
        />
      </div>
    </FloorBoard>
  )
}

/** 방 → 요일 → 시각 → 길이와 인원. 바꿀 때마다 위의 자리와 총액이 바뀐다. */
export function WeeksStep({ studio, rooms, draft }: { studio: Studio; rooms: Room[]; draft: Draft }) {
  const { room, weekday, weekdays, starts, start, minutes, lengths, people, weeks, go } = draft
  const at = lengths.indexOf(minutes)
  return (
    <>
      <WeekPanel draft={draft} />
      <Part title="방">
        <ul role="radiogroup" aria-label="방" className="grid grid-cols-2 gap-2 xl:grid-cols-4">
          {rooms.map((one) => {
            const on = one.id === room.id
            return (
              <li key={one.id}>
                <Button type="button" variant="plain" size="none" role="radio" aria-checked={on} onClick={() => go({ room: one.slug })} className={cn('block w-full overflow-hidden rounded-control border bg-card text-left font-normal whitespace-normal', on ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-line-strong')}>
                  <Photo image={one.photos[0]} alt="" sizes="(min-width: 1280px) 16vw, 45vw" className="aspect-[3/2] w-full" />
                  <span className="block px-3 pt-3 pb-3">
                    <span className={cn('wide block text-[1.0625rem] leading-none tracking-[-0.02em]', on && 'text-primary')}>{one.name}</span>
                    <span className="mt-2 block text-label tabular-nums">{draft.spots?.[0] ? `시간당 ${won(hourPrice(one, draft.spots[0].day))}` : '—'}</span>
                    <span className="block text-caption text-muted-foreground">최대 {one.maxPeople}명 · {one.floor}</span>
                  </span>
                </Button>
              </li>
            )
          })}
        </ul>
      </Part>
      <Part title="요일"><WeekdayPicker open={weekdays} value={weekday} onChange={(next) => go({ weekday: next })} className="max-w-2xl" /></Part>
      <Part title="시작 시간" note="점 하나가 한 주를 나타냅니다. 진한 점은 예약 가능한 주입니다.">
        {starts.length ? <StartPicker starts={starts} value={start} onChange={(next) => go({ at: next })} /> : <Skeleton className="h-50 w-full" />}
      </Part>
      <Part title="이용 시간·인원·기간">
        <div className="flex flex-wrap gap-2">
          <Stepper label="이용 시간" value={minutes} text={lengthLabel(minutes)} canLess={at > 0} canMore={at < lengths.length - 1} onLess={() => go({ len: lengths[at - 1] })} onMore={() => go({ len: lengths[at + 1] })} className="max-sm:w-full" />
          <Stepper label="인원" value={people} text={`${people}명`} canLess={people > 1} canMore={people < room.maxPeople} onLess={() => go({ people: people - 1 })} onMore={() => go({ people: people + 1 })} className="max-sm:flex-1" />
          <Stepper label="주 수" value={weeks} text={`${weeks}주`} canLess={weeks > 1} canMore={weeks < WEEKS} onLess={() => go({ weeks: weeks - 1 })} onMore={() => go({ weeks: weeks + 1 })} className="max-sm:flex-1" />
        </div>
      </Part>
      <Part title="결제와 취소"><PayRules studio={studio} className="max-w-2xl" /></Part>
    </>
  )
}

function Part({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="pt-9 md:pt-12">
      <h2 className="text-title-md font-semibold">{title}</h2>
      {note ? <p className="mt-0.5 text-label text-muted-foreground">{note}</p> : null}
      <div className="mt-3.5">{children}</div>
    </section>
  )
}
