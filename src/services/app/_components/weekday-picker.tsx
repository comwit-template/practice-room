'use client'

import { WEEKDAYS } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { cn } from '@/lib/utils'

/** 월요일부터 일요일까지. 고른 방이 쉬는 요일은 누를 수 없다. */
export function WeekdayPicker({ open, value, onChange, className }: { open: number[]; value: number; onChange(weekday: number): void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="요일" className={cn('grid grid-cols-7 gap-1', className)}>
      {[1, 2, 3, 4, 5, 6, 0].map((day) => {
        const on = day === value
        return (
          <Button key={day} type="button" variant="outline" role="radio" aria-checked={on} aria-label={`${WEEKDAYS[day]}요일`} disabled={!open.includes(day)} onClick={() => onChange(day)} className={cn('h-12 min-w-0 px-0 text-body', on ? 'border-primary bg-primary font-semibold text-primary-foreground hover:bg-primary hover:text-primary-foreground' : 'border-border bg-card font-normal')}>
            {WEEKDAYS[day]}
          </Button>
        )
      })}
    </div>
  )
}
