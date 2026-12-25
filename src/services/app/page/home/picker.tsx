'use client'

import Link from 'next/link'
import { ChevronDownIcon } from '@comwit/ui/icons'
import { clock, lengthLabel } from '@/lib/booking'
import { won, type StudioView } from '@/lib/studio'
import { focusRing } from '@/lib/interaction'
import { cn } from '@/lib/utils'
import { container, planHref, RoomTabs, Stepper, WeekdayPicker, type Plan, type PlanInput } from '@/services/app/_components'

/** 첫 화면 바로 아래의 한 줄. 방, 요일, 시각, 길이를 바꾸면 위의 자리와 총액이 함께 바뀐다. */
export function Picker({ studio, rooms, plan, failed, onChange }: Pick<StudioView, 'studio' | 'rooms'> & { plan: Plan; failed: string | null; onChange(change: PlanInput): void }) {
  const { room, weekday, weekdays, start, starts, minutes, lengths, picked, price } = plan
  const [at, length] = [starts.findIndex((item) => item.start === start), lengths.indexOf(minutes)]
  return (
    <section aria-label="매주 쓸 시간 고르기" className="border-b border-border bg-card">
      <div className={cn(container, 'grid gap-x-6 gap-y-3 pt-3 pb-5 md:py-6 lg:grid-cols-[max-content_minmax(15rem,1fr)_auto_auto_minmax(14rem,auto)] lg:items-center xl:gap-x-8')}>
        <p className="text-title-sm font-semibold md:hidden">{studio.hero.title}</p>
        <RoomTabs rooms={rooms} value={room.id} onChange={({ slug }) => onChange({ room: slug })} />
        <WeekdayPicker open={weekdays} value={weekday} onChange={(next) => onChange({ weekday: next })} />
        <div className="grid grid-cols-2 gap-2 lg:contents">
          <Stepper label="시작 시각" value={start ?? 0} text={start === null ? '––:––' : clock(start)} canLess={at > 0} canMore={at >= 0 && at < starts.length - 1} onLess={() => onChange({ start: starts[at - 1].start })} onMore={() => onChange({ start: starts[at + 1].start })} className="w-full lg:w-36" />
          <Stepper label="이용 시간" value={minutes} text={lengthLabel(minutes)} canLess={length > 0} canMore={length < lengths.length - 1} onLess={() => onChange({ minutes: lengths[length - 1] })} onMore={() => onChange({ minutes: lengths[length + 1] })} className="w-full lg:w-40" />
        </div>
        <Link href={planHref(plan)} className={cn('flex h-14 items-center justify-between gap-4 rounded-control bg-primary px-5 text-primary-foreground transition-colors hover:bg-primary-strong', focusRing)}>
          <span className="text-body font-semibold">{plan.spots ? `빈 ${picked.length}주 예약하기` : '예약하기'}</span>
          <span aria-live="polite" className="text-label tabular-nums opacity-90">{plan.spots ? won(price.total) : <ChevronDownIcon className="size-4" />}</span>
        </Link>
        {failed ? <p role="alert" className="text-label text-destructive lg:col-span-full">{failed}</p> : null}
      </div>
    </section>
  )
}
