'use client'

import { Button } from '@/lib/components/ui/button'
import { clock, lengthLabel } from '@/lib/booking'
import { hourPrice, won, type StudioView } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { container, Stepper, WeekdayPicker, type Plan, type PlanInput } from '@/services/app/_components'

export function Picker({ rooms, plan, failed, onChange }: Pick<StudioView, 'rooms'> & { plan: Plan; failed: string | null; onChange(change: PlanInput): void }) {
  const { room, weekday, weekdays, start, starts, minutes, lengths, spots } = plan
  const [at, length] = [starts.findIndex((item) => item.start === start), lengths.indexOf(minutes)]
  return (
    <section aria-label="연습실과 이용 시간" className="relative bg-card text-card-foreground">
      <div className={cn(container, 'grid gap-2.5 py-3 md:gap-5 md:py-6')}>
        <div role="radiogroup" aria-label="연습실" className="grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-4 md:gap-6">
          {rooms.map((one) => {
            const on = one.id === room.id
            return (
              <Button key={one.id} type="button" role="radio" aria-checked={on} variant="plain" size="none" onClick={() => onChange({ room: one.slug })}
                className={cn('block min-w-0 border-b-2 pb-1.5 text-left whitespace-normal md:pb-3', on ? 'border-primary text-primary' : 'border-border text-soft-foreground hover:border-primary')}>
                <span className="flex flex-wrap items-center justify-between gap-1">
                  <span className="wide text-label md:text-title-sm xl:text-title-lg">{one.name}</span>
                  <span className="text-caption md:text-label">최대 {one.maxPeople}명</span>
                </span>
                <span className="mt-0.5 block text-caption md:mt-1 lg:text-body">{one.line}</span>
                <span className="mt-0.5 block text-caption tabular-nums md:mt-1 md:text-label">{one.floor}{spots?.[0] ? ` · ${won(hourPrice(one, spots[0].day))}/시간` : ''}</span>
              </Button>
            )
          })}
        </div>
        <div className="grid gap-2 md:grid-cols-2 md:gap-6">
          <WeekdayPicker open={weekdays} value={weekday} onChange={(next) => onChange({ weekday: next })} />
          <div className="grid grid-cols-2 gap-2">
            <Stepper label="시작 시각" value={start ?? 0} text={start === null ? '––:––' : clock(start)} canLess={at > 0} canMore={at >= 0 && at < starts.length - 1} onLess={() => onChange({ start: starts[at - 1].start })} onMore={() => onChange({ start: starts[at + 1].start })} className="w-full min-w-0 max-sm:[&_button]:w-9" />
            <Stepper label="이용 시간" value={minutes} text={lengthLabel(minutes)} canLess={length > 0} canMore={length < lengths.length - 1} onLess={() => onChange({ minutes: lengths[length - 1] })} onMore={() => onChange({ minutes: lengths[length + 1] })} className="w-full min-w-0 max-sm:[&_button]:w-9" />
          </div>
        </div>
        {failed ? <p role="alert" className="text-label text-destructive lg:col-span-full">{failed}</p> : null}
      </div>
    </section>
  )
}
