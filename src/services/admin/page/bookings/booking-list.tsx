'use client'

import { SearchIcon } from '@comwit/ui/icons'
import { clock, dayLabel } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { Input } from '@/lib/components/ui/input'
import { Pager } from '@/lib/components/ui/pager'
import { SegmentedControl } from '@/lib/components/ui/segmented-control'
import { Skeleton } from '@/lib/components/ui/skeleton'
import { BOOKING_STATUS, won, type BookingStatus } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { adminCard } from '@/services/admin/_components'
import { useAdminBooking, type AdminBooking } from '@/services/admin/state/booking'
import { StatusChip } from './status-chip'

const EMPTY: Record<BookingStatus | 'all', string> = {
  requested: '확정을 기다리는 신청이 없어요.',
  confirmed: '확정한 예약이 없어요.',
  done: '이용을 마친 예약이 없어요.',
  cancelled: '취소된 예약이 없어요.',
  all: '아직 예약이 없어요.',
}

/** 함께 신청한 주 가운데 확정을 기다리는 주 */
const waiting = ({ series }: AdminBooking) => series.filter(({ status }) => status === 'requested').length

export function BookingList() {
  const booking = useAdminBooking((state) => ({
    arg: state.arg,
    list: state.list.load(state.arg),
    counts: state.counts.load(),
    busy: state.busy,
    actions: state.actions,
  }))
  const { arg, list, counts } = booking
  const { items, page, totalPages } = list.data
  const tabs = [
    ...(Object.keys(BOOKING_STATUS) as BookingStatus[]).map((status) => ({ value: status as BookingStatus | null, label: BOOKING_STATUS[status], count: counts.data?.[status] })),
    { value: null, label: '전체' },
  ]
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl aria-label="예약 상태" options={tabs} value={arg.status} onValueChange={(status) => booking.actions.show({ status })} size="md" className="max-w-full overflow-x-auto" />
        <label className="relative block w-full max-w-xs">
          <span className="sr-only">이름, 전화번호, 예약번호로 찾기</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={arg.search} maxLength={40} onChange={(event) => booking.actions.show({ search: event.target.value })} placeholder="이름, 전화, 예약번호" className="h-11 bg-card pl-10" />
        </label>
      </div>
      {list.isError ? <p role="alert" className="text-body text-destructive">{list.error}</p> : null}
      <ul className={cn(adminCard, 'divide-y divide-border')} aria-busy={list.isFetching}>
        {!list.isSuccess && !list.isError ? Array.from({ length: 4 }, (_, index) => <li key={index} className="p-5"><Skeleton className="h-10 w-full" /></li>) : null}
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 pr-4">
            <Button type="button" variant="plain" size="none" onClick={() => booking.actions.open(item.id)} className="grid min-w-0 flex-1 grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 py-4 pl-5 text-left hover:bg-secondary/60 md:grid-cols-[6rem_7rem_1fr_7rem_9rem]">
              <StatusChip status={item.status} />
              <span className="truncate text-title-sm">{item.name}</span>
              <span className="col-span-2 truncate text-body-sm text-soft-foreground md:col-span-1">{item.roomName}, {dayLabel(item.day)} {clock(item.start)} – {clock(item.start + item.minutes)}{item.series.length > 1 ? <span className="ml-2 text-muted-foreground">{item.series.length}주 가운데 {item.series.findIndex(({ id }) => id === item.id) + 1}주째</span> : null}</span>
              <span className="hidden text-right text-label tabular-nums md:block">{won(item.total)}</span>
              <span className="hidden text-right text-body-sm text-muted-foreground tabular-nums md:block">{item.createdLabel}</span>
            </Button>
            {item.status === 'requested' ? (
              <Button type="button" className="h-10 px-4" disabled={booking.busy} onClick={() => (waiting(item) > 1 ? booking.actions.confirmAll(item) : booking.actions.setStatus(item, 'confirmed'))} aria-label={`${item.name} 예약 확정`}>{waiting(item) > 1 ? `${waiting(item)}주 확정` : '확정'}</Button>
            ) : null}
          </li>
        ))}
        {list.isSuccess && !items.length ? <li className="px-5 py-14 text-center text-body text-muted-foreground">{arg.search ? '찾는 예약이 없어요.' : EMPTY[arg.status ?? 'all']}</li> : null}
      </ul>
      <Pager page={page} totalPages={totalPages} onChange={(next) => booking.actions.show({ page: next })} />
    </section>
  )
}
