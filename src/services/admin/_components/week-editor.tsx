'use client'

import { clock, minuteOf, WEEKDAYS } from '@/lib/booking'
import { Checkbox } from '@/lib/components/ui/checkbox'
import { Label } from '@/lib/components/ui/label'
import { TimePicker } from '@/lib/components/ui/time-picker'

type Hour = { open: boolean; opensAt: number; closesAt: number }

/** 월요일부터 일요일까지 여는 시간. 연습실과 방이 함께 쓴다. */
export function WeekEditor({ week, onChange }: { week: Hour[]; onChange(week: Hour[]): void }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {[1, 2, 3, 4, 5, 6, 0].map((day) => {
        const hour = week[day]
        const change = (next: Partial<Hour>) => onChange(week.map((other, index) => (index === day ? { ...other, ...next } : other)))
        return (
          <li key={day} className="grid min-h-15 grid-cols-[5.5rem_1fr] items-center gap-3 py-2">
            <Label className="flex h-11 items-center gap-2.5 text-body"><Checkbox checked={hour.open} onCheckedChange={(open) => change({ open: open === true })} /> {WEEKDAYS[day]}</Label>
            {hour.open ? (
              <span className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <TimePicker value={clock(hour.opensAt)} onChange={(value) => change({ opensAt: minuteOf(value) })} className="h-11 bg-card" />
                <span aria-hidden="true">–</span>
                <TimePicker value={clock(hour.closesAt)} onChange={(value) => change({ closesAt: minuteOf(value) })} className="h-11 bg-card" />
              </span>
            ) : (
              <span className="text-label text-muted-foreground">쉬는 날</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
