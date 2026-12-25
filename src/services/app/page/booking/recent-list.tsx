'use client'

import { ChevronRightIcon } from '@comwit/ui/icons'
import { clock, dayLabel, WEEKDAYS, weekday } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { won } from '@/lib/studio'
import { sectionTitle } from '@/services/app/_components'
import { useBooking } from '@/services/app/state/booking'

/** 견본에서만 보인다. 실제 사이트에서는 예약번호로만 찾는다. */
export function RecentList() {
  const booking = useBooking((state) => ({ recent: state.recent.load(), actions: state.actions }))
  const series = [...Map.groupBy(booking.recent.data, ({ code }) => code).values()].map((weeks) => [...weeks].sort((a, b) => a.day.localeCompare(b.day)))
  if (!series.length) return null
  return (
    <section>
      <h2 className={sectionTitle}>이 브라우저에서 신청한 예약</h2>
      <p className="mt-2 text-label text-muted-foreground">견본이라 연습실에는 접수되지 않았어요.</p>
      <ul className="mt-6 divide-y divide-border border-y border-border">
        {series.map((weeks) => {
          const [first] = weeks
          const live = weeks.filter(({ status }) => status !== 'cancelled')
          return (
            <li key={first.code}>
              <Button type="button" variant="plain" size="none" onClick={() => booking.actions.show(weeks)} className="flex w-full items-center gap-5 py-4 text-left">
                <span className="wide w-24 shrink-0 text-[0.9375rem] tracking-[-0.02em] text-primary">{first.roomName}</span>
                <span className="min-w-0 flex-1 text-label text-soft-foreground">매주 {WEEKDAYS[weekday(first.day)]}요일 {clock(first.start)}, {dayLabel(first.day)}부터</span>
                <span className="shrink-0 text-right text-label"><span className="block font-medium">{live.length ? `${live.length}주` : '취소'}</span><span className="block text-muted-foreground tabular-nums max-sm:hidden">{won(live.reduce((sum, { total }) => sum + total, 0))}</span></span>
                <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
              </Button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
