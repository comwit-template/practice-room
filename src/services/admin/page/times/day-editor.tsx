'use client'

import { useState } from 'react'
import { clock, clockLabel, minuteOf, shortDay, type Day, type Minute } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { SegmentedControl } from '@/lib/components/ui/segmented-control'
import { TextField } from '@/lib/components/ui/text-field'
import { TimePicker } from '@/lib/components/ui/time-picker'
import { cn } from '@/lib/utils'
import { adminCard, TextInput } from '@/services/admin/_components'
import { useAdminCalendar, type AdminCalendar } from '@/services/admin/state/calendar'

export function DayEditor({ room, range, days, onDone }: { room: AdminCalendar['rooms'][number]; range: { from: Minute; to: Minute }; days: Day[]; onDone(): void }) {
  const calendar = useAdminCalendar((state) => ({ busy: state.busy, actions: state.actions }))
  const [whole, setWhole] = useState(true)
  const [from, setFrom] = useState(clock(range.from))
  const [to, setTo] = useState(clock(range.to))
  const [reason, setReason] = useState('')
  const sheets = room.days.filter(({ day }) => days.includes(day))
  const blocks = sheets.flatMap(({ day, blocks: list }) => list.map((block) => ({ ...block, day })))
  if (!days.length)
    return <aside className={cn(adminCard, 'p-6 text-body text-muted-foreground')}>달력에서 날짜를 누르면 그날 하루나 몇 시간을 막을 수 있어요. 여러 날을 함께 골라도 돼요.</aside>

  const span = whole ? range : { from: minuteOf(from), to: minuteOf(to) }
  const busy = sheets.some(({ rents }) => rents.some((rent) => rent.from < span.to && span.from < rent.to))
  return (
    <aside className={cn(adminCard, 'divide-y divide-border')}>
      <h2 className="px-6 py-5 text-title-md">{room.name}, {days.length === 1 ? shortDay(days[0]) : `${days.length}일`}</h2>
      <div className="space-y-4 px-6 py-5">
        <SegmentedControl aria-label="막을 시간" size="md" options={[{ value: 'day', label: '하루 종일' }, { value: 'time', label: '몇 시간만' }]} value={whole ? 'day' : 'time'} onValueChange={(value) => setWhole(value === 'day')} />
        {whole ? null : (
          <div className="grid grid-cols-2 gap-3">
            <TextField label="부터"><TimePicker value={from} stepMinutes={10} onChange={setFrom} className="h-11 bg-card" /></TextField>
            <TextField label="까지"><TimePicker value={to} stepMinutes={10} onChange={setTo} className="h-11 bg-card" /></TextField>
          </div>
        )}
        <TextInput label="막는 까닭" value={reason} placeholder="바닥 수리" helperText="예약하는 분에게는 보이지 않아요." onChange={(value) => setReason(value.slice(0, 60))} />
        <Button
          type="button"
          className="h-11 w-full"
          disabled={calendar.busy || busy || span.from >= span.to}
          onClick={async () => {
            if (await calendar.actions.block({ roomId: room.id, days, ...span, reason })) onDone()
          }}
        >
          예약 막기
        </Button>
        {busy ? <p className="text-label text-destructive">이 시간에 예약이 있어요. 예약을 옮기거나 시간을 줄여 주세요.</p> : null}
      </div>
      {blocks.length ? (
        <ul className="divide-y divide-border">
          {blocks.map((block) => (
            <li key={block.id} className="flex items-center gap-3 py-3 pr-4 pl-6">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-label font-medium">{block.reason || '막은 시간'}</span>
                <span className="block text-caption text-muted-foreground tabular-nums">{shortDay(block.day)} {clockLabel(block.from)} – {clockLabel(block.to)}</span>
              </span>
              <Button type="button" variant="outline" className="h-10 bg-card" disabled={calendar.busy} onClick={() => calendar.actions.unblock([block.id])} aria-label={`${shortDay(block.day)} ${block.reason} 열기`}>열기</Button>
            </li>
          ))}
        </ul>
      ) : null}
    </aside>
  )
}
