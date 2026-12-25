'use client'

import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@comwit/ui/icons'
import { addMonths, dayLabel, kstToday, monthDays, monthLabel, monthOf, WEEKDAYS, weekday, type Day } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { SegmentedControl } from '@/lib/components/ui/segmented-control'
import { Skeleton } from '@/lib/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { AdminPage, AdminPageHeader, adminCard } from '@/services/admin/_components'
import { useAdminCalendar, type AdminSheet } from '@/services/admin/state/calendar'
import { DayEditor } from './day-editor'

/** 수리, 답사, 전화로 받은 예약처럼 방 하나를 비우는 시간을 막는다. 연습실이 모두 쉬는 날은 연습실 정보에서 정한다. */
export default function AdminTimes() {
  const [month, setMonth] = useState(() => monthOf(kstToday()))
  const [picked, setPicked] = useState<{ roomId: string | null; days: Day[] }>({ roomId: null, days: [] })
  const calendar = useAdminCalendar((state) => ({ sheets: state.sheets.load({ from: `${month}-01`, to: `${addMonths(month, 1)}-01` }) }))
  const { data, isError, error } = calendar.sheets
  const room = data?.rooms.find(({ id }) => id === picked.roomId) ?? data?.rooms[0]
  const clear = () => setPicked((now) => ({ ...now, days: [] }))
  const move = (count: number) => {
    setMonth(addMonths(month, count))
    clear()
  }
  const toggle = (day: Day) => setPicked((now) => ({ ...now, days: now.days.includes(day) ? now.days.filter((other) => other !== day) : [...now.days, day].sort() }))

  return (
    <AdminPage width="6xl">
      <AdminPageHeader title="시간 막기" />
      {isError ? <p role="alert" className="text-body text-destructive">{error}</p> : null}
      {data && room ? (
        <>
          <SegmentedControl aria-label="방" size="md" options={data.rooms.map(({ id, name, active }) => ({ value: id, label: active ? name : `${name} (숨김)` }))} value={room.id} onValueChange={(roomId) => setPicked({ roomId, days: [] })} />
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
            <section className={cn(adminCard, 'p-4 sm:p-6')}>
              <div className="flex items-center justify-between">
                <h2 className="text-title-lg">{monthLabel(month)}</h2>
                <div className="flex">
                  <Button type="button" variant="ghost" className="size-11 p-0" onClick={() => move(-1)} aria-label="앞 달"><ChevronLeftIcon className="size-5" /></Button>
                  <Button type="button" variant="ghost" className="size-11 p-0" onClick={() => move(1)} aria-label="다음 달"><ChevronRightIcon className="size-5" /></Button>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-7 pb-2 text-center text-caption text-muted-foreground">{WEEKDAYS.map((name) => <span key={name}>{name}</span>)}</div>
              <div className="grid grid-cols-7 gap-1" aria-busy={calendar.sheets.isFetching}>
                {monthDays(month).map((day, index) => (
                  <DayCell key={day} day={day} sheet={room.days[index]?.day === day ? room.days[index] : undefined} past={day < data.now.day} on={picked.days.includes(day)} onToggle={toggle} />
                ))}
              </div>
              {picked.days.length ? <Button type="button" variant="ghost" className="mt-3 h-10" onClick={clear}>고른 날 비우기</Button> : null}
            </section>
            <DayEditor key={`${room.id}${picked.days.join()}`} room={room} range={data} days={picked.days} onDone={clear} />
          </div>
        </>
      ) : isError ? null : <Skeleton className="h-[34rem] w-full rounded-card" />}
    </AdminPage>
  )
}

function DayCell({ day, sheet, past, on, onToggle }: { day: Day; sheet?: AdminSheet; past: boolean; on: boolean; onToggle(day: Day): void }) {
  const works = Boolean(sheet?.windows.length)
  const rents = sheet?.rents.length ?? 0
  const block = sheet?.blocks[0]
  return (
    <Button
      type="button"
      variant="plain"
      size="none"
      disabled={past || !works}
      aria-pressed={on}
      aria-label={[dayLabel(day), !works ? '쉬는 날' : rents ? `예약 ${rents}건` : '예약 없음', block ? `막음 ${block.reason}` : ''].filter(Boolean).join(', ')}
      onClick={() => onToggle(day)}
      style={day.endsWith('-01') ? { gridColumnStart: weekday(day) + 1 } : undefined}
      className={cn(
        'flex h-16 min-w-0 flex-col items-stretch justify-start gap-0 rounded-control p-1.5 text-left ring-1 ring-inset sm:h-20 sm:p-2.5',
        on ? 'bg-primary-surface ring-2 ring-primary' : 'ring-border hover:ring-input',
        !on && block && 'bg-[repeating-linear-gradient(135deg,var(--surface-subtle)_0_5px,transparent_5px_10px)]',
      )}
    >
      <span className="text-caption tabular-nums">{Number(day.slice(8))}</span>
      <span className="mt-auto truncate text-[0.6875rem] text-muted-foreground sm:text-caption">{block ? block.reason || '막음' : ''}</span>
      <span className="truncate text-[0.75rem] font-medium tabular-nums sm:text-label">{!works ? '' : rents ? `${rents}건` : ''}</span>
    </Button>
  )
}
