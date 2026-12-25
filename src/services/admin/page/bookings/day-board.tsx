'use client'

import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@comwit/ui/icons'
import { addDays, clock, clockLabel, dayLabel, kstToday, type Day, type Minute } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { Skeleton } from '@/lib/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { adminCard } from '@/services/admin/_components'
import { useAdminBooking } from '@/services/admin/state/booking'
import { useAdminCalendar } from '@/services/admin/state/calendar'
import { STATUS_STYLE } from './status-chip'

/** 1분을 몇 픽셀로 그릴지. 한 시간이 48px 다. */
const SCALE = 0.8

/** 하루를 방마다 한 줄로 세운 시간표. 예약 앞뒤의 빗금은 준비와 정리 시간이다. 예약을 누르면 옆에 열린다. */
export function DayBoard() {
  const [day, setDay] = useState<Day>(() => kstToday())
  const calendar = useAdminCalendar((state) => ({ sheets: state.sheets.load({ from: day, to: addDays(day, 1) }) }))
  const booking = useAdminBooking((state) => ({ actions: state.actions }))
  const { data, isError, error } = calendar.sheets
  return (
    <section aria-label="하루 시간표" className={cn(adminCard, 'overflow-hidden')}>
      <div className="flex items-center justify-between px-5 py-3">
        <h2 className="text-title-md tabular-nums">{dayLabel(day)}</h2>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" className="size-11 p-0" onClick={() => setDay(addDays(day, -1))} aria-label="앞날"><ChevronLeftIcon className="size-5" /></Button>
          <Button type="button" variant="outline" className="h-10 bg-card" onClick={() => setDay(kstToday())}>오늘</Button>
          <Button type="button" variant="ghost" className="size-11 p-0" onClick={() => setDay(addDays(day, 1))} aria-label="다음 날"><ChevronRightIcon className="size-5" /></Button>
        </div>
      </div>
      {isError ? <p role="alert" className="px-5 pb-5 text-body text-destructive">{error}</p> : null}
      {data ? (
        <div className="max-h-[40rem] overflow-auto border-t border-border" tabIndex={0} aria-label="시간표">
          <div className="grid min-w-[40rem]" style={{ gridTemplateColumns: `4rem repeat(${data.rooms.length}, minmax(0, 1fr))` }}>
            <span className="sticky top-0 z-raised border-b border-border bg-card" />
            {data.rooms.map(({ id, name, active }) => (
              <span key={id} className="sticky top-0 z-raised border-b border-l border-border bg-card px-3 py-2.5 text-label font-semibold">{name}{active ? null : <span className="ml-1.5 font-normal text-muted-foreground">숨김</span>}</span>
            ))}
            <Hours from={data.from} to={data.to} />
            {data.rooms.map((room) => {
              const [sheet] = room.days
              const place = (from: Minute, to: Minute) => ({ top: (from - data.from) * SCALE, height: (Math.min(to, data.to) - from) * SCALE })
              return (
                <div key={room.id} className="relative border-l border-border bg-secondary" style={{ height: (data.to - data.from) * SCALE }}>
                  {sheet.windows.map(([from, to]) => <span key={from} className="absolute inset-x-0 bg-[repeating-linear-gradient(to_bottom,var(--line)_0_1px,transparent_1px_48px)] bg-card" style={place(from, to)} />)}
                  {sheet.day !== day || sheet.windows.length ? null : <span className="absolute inset-x-0 top-6 text-center text-label text-muted-foreground">쉬는 날</span>}
                  {sheet.blocks.map(({ id, from, to, reason }) => (
                    <span key={id} style={place(from, to)} className="absolute inset-x-1 overflow-hidden rounded-control bg-[repeating-linear-gradient(135deg,var(--fill)_0_5px,var(--canvas-raised)_5px_10px)] p-1.5">
                      <span className="bg-card px-1.5 py-0.5 text-caption text-soft-foreground">{reason || '막음'}</span>
                    </span>
                  ))}
                  {sheet.rents.map(({ id, from, to }) => <span key={`gap${id}`} aria-hidden="true" style={place(from, to)} className="hatch absolute inset-x-1" />)}
                  {sheet.rents.map(({ id, start, end, name, status, people }) => (
                    <Button
                      key={id}
                      type="button"
                      variant="plain"
                      size="none"
                      style={place(start, end)}
                      onClick={() => booking.actions.open(id)}
                      aria-label={`${clockLabel(start)} ${name}, ${people}명`}
                      className={cn('absolute inset-x-1 flex flex-col items-start justify-start gap-0 overflow-hidden rounded-control border border-card px-2.5 py-1.5 text-left text-caption leading-tight', STATUS_STYLE[status])}
                    >
                      <span className="w-full truncate font-semibold tabular-nums">{clock(start)} – {clock(end)}</span>
                      <span className="w-full truncate opacity-85">{name}, {people}명</span>
                    </Button>
                  ))}
                  {day === data.now.day && data.now.minute > data.from && data.now.minute < data.to ? <span aria-hidden="true" className="absolute inset-x-0 z-raised h-px bg-destructive" style={{ top: (data.now.minute - data.from) * SCALE }} /> : null}
                </div>
              )
            })}
          </div>
        </div>
      ) : isError ? null : <Skeleton className="m-5 h-96" />}
    </section>
  )
}

function Hours({ from, to }: { from: Minute; to: Minute }) {
  const hours = Array.from({ length: Math.ceil((to - from) / 60) }, (_, index) => Math.ceil(from / 60) * 60 + index * 60).filter((minute) => minute < to)
  return (
    <div className="relative" style={{ height: (to - from) * SCALE }}>
      {hours.map((minute) => <span key={minute} className="absolute right-3 pt-0.5 text-caption text-muted-foreground tabular-nums" style={{ top: (minute - from) * SCALE }}>{clock(minute)}</span>)}
    </div>
  )
}
