'use client'

import { clock, clockLabel, type Minute } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { WEEKS } from '@/lib/studio'
import { cn } from '@/lib/utils'

/** 시작 시각. 시각 아래의 점 여덟 개가 여덟 주이고, 찬 주는 비어 있다. */
export function StartPicker({ starts, value, onChange, className }: { starts: { start: Minute; marks: boolean[]; open: number }[]; value: Minute | null; onChange(start: Minute): void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="시작 시각" className={cn('grid grid-cols-4 gap-1 sm:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8', className)}>
      {starts.map(({ start, marks, open }) => {
        const on = start === value
        return (
          <Button
            key={start}
            type="button"
            variant="outline"
            role="radio"
            aria-checked={on}
            aria-label={`${clockLabel(start)}, ${WEEKS}주 가운데 ${open}주 예약 가능`}
            disabled={!open}
            onClick={() => onChange(start)}
            className={cn('h-15 min-w-0 flex-col gap-2 px-0', on ? 'border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground' : 'border-border bg-card')}
          >
            <span className="text-body leading-none font-medium tabular-nums">{clock(start)}</span>
            <span aria-hidden="true" className="flex gap-[3px]">
              {marks.map((free, index) => <span key={index} className={cn('size-1 rounded-full', free ? 'bg-current' : 'bg-current opacity-20')} />)}
            </span>
          </Button>
        )
      })}
    </div>
  )
}
