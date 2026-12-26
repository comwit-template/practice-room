'use client'

import { useState } from 'react'
import Link from 'next/link'
import { clock, dayLabel, kstNow, lengthLabel, WEEKDAYS, weekday } from '@/lib/booking'
import { sampleSite } from '@/lib/site-mode'
import { Button } from '@/lib/components/ui/button'
import { BOOKING_STATUS, canCancel, won, type Booking, type Studio } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { bookingMarks, container, FloorBoard, FloorMarks, pageTitle, PayRules } from '@/services/app/_components'
import { useBooking } from '@/services/app/state/booking'

function headOf(weeks: Booking[]): { title: string; text: string } {
  const has = (status: Booking['status']) => weeks.some((week) => week.status === status)
  if (sampleSite) return {
    title: has('requested') ? '예약 체험 · 확정 대기' : '예약 체험 · 전체 취소',
    text: '이 브라우저에만 저장한 체험 내역입니다. 연습실에 신청을 보내지 않았으며 실제 예약이나 결제는 없습니다.',
  }
  if (has('requested')) return { title: '예약 신청 접수 · 확정 대기', text: '확정 대기 중인 일정은 연습실에서 검토 후 연락드립니다. 확정 안내를 받은 뒤 입금해 주세요.' }
  if (has('confirmed')) return { title: '예약 확정', text: '예약 시작 시간부터 입실할 수 있습니다.' }
  if (has('done')) return { title: '이용 완료', text: '두고 가신 물건이 있으면 전화로 알려 주세요.' }
  return { title: '예약 전체 취소', text: '다른 시간이 필요하면 다시 골라 주세요.' }
}

/** 신청한 주를 바닥의 자리로 보여 준다. 한 주를 취소하면 그 자리의 테이프만 떨어진다. */
export function BookingCard({ weeks, studio }: { weeks: Booking[]; studio: Studio }) {
  const booking = useBooking((state) => ({ busy: state.busy, actions: state.actions }))
  const [now] = useState(() => kstNow())
  const [first] = weeks
  const head = headOf(weeks)
  const live = weeks.filter(({ status }) => status !== 'cancelled')
  const open = weeks.filter((week) => canCancel(week, now))
  const rows = [
    ['예약번호', first.code],
    ['인원', `${first.people}명`],
    ['예약자', `${first.name} · ${first.phone}`],
    ...first.answers.map(({ label, value }) => [label, value]),
    ...(first.memo ? [['요청 사항', first.memo]] : []),
    ['오시는 곳', studio.location.address],
  ]
  return (
    <div className="pb-24 md:pb-36">
      <FloorBoard>
        <div className={cn(container, 'pt-7 pb-6 max-md:px-3 md:pt-12 md:pb-10')}>
          <h1 className={cn(pageTitle, 'max-md:px-2')}>{head.title}</h1>
          <p className="mt-1.5 text-body text-pretty opacity-90 max-md:px-2">{head.text}</p>
          <FloorMarks marks={bookingMarks(weeks)} className="mt-6 gap-y-3 md:mt-10" />
        </div>
      </FloorBoard>
      <div className={cn(container, 'grid gap-12 pt-9 md:pt-14 lg:grid-cols-[1fr_24rem] lg:gap-20')}>
        <div>
          <h2 className="text-title-lg font-semibold tabular-nums">매주 {WEEKDAYS[weekday(first.day)]}요일, {lengthLabel(first.minutes)}</h2>
          <ul className="mt-5 border-t border-foreground">
            {weeks.map((week) => {
              const gone = week.status === 'cancelled'
              return (
                <li key={week.id} className="grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-4 border-b border-border py-2.5 sm:grid-cols-[9.5rem_1fr_auto_6rem]">
                  <span className={cn('text-body font-medium tabular-nums max-sm:col-start-1 max-sm:row-start-1', gone && 'text-muted-foreground line-through decoration-1')}>{dayLabel(week.day)}</span>
                  <span className={cn('text-label text-soft-foreground tabular-nums max-sm:col-start-1 max-sm:row-start-2', gone && 'text-muted-foreground')}>{week.roomName}, {clock(week.start)} – {clock(week.start + week.minutes)}{canCancel(week, now) ? (week.status === 'requested' ? ' · 확정 대기' : ' · 확정') : null}</span>
                  <span className={cn('text-right text-body tabular-nums max-sm:col-start-2 max-sm:row-start-1', gone && 'text-muted-foreground line-through decoration-1')}>{won(week.total)}</span>
                  <span className="text-right max-sm:col-start-2 max-sm:row-start-2 max-sm:mt-1.5">
                    {canCancel(week, now) ? (
                      <Button type="button" variant="outline" className="h-10 bg-card px-3.5 text-label" disabled={booking.busy} onClick={() => booking.actions.cancel([week])} aria-label={`${dayLabel(week.day)} 한 주 취소`}>취소</Button>
                    ) : <span className="text-label text-muted-foreground">{BOOKING_STATUS[week.status]}</span>}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="flex items-baseline justify-between gap-4 pt-4 text-body font-medium">{live.length}주 합계<span className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{won(live.reduce((sum, { total }) => sum + total, 0))}</span></p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-12 bg-card px-5" onClick={() => booking.actions.show([])}>다른 예약 찾기</Button>
            {open.length > 1 ? <Button type="button" variant="ghost" className="h-12 px-5 text-destructive" disabled={booking.busy} onClick={() => booking.actions.cancel(open)}>남은 {open.length}주 모두 취소</Button> : null}
            {live.length ? null : <Button asChild className="h-12 px-5"><Link href="/reserve">다시 예약하기</Link></Button>}
          </div>
          <dl className="mt-10 border-t border-foreground">
            {rows.map(([name, value]) => (
              <div key={name} className="grid gap-0.5 border-b border-border py-3.5 sm:grid-cols-[9.5rem_1fr]">
                <dt className="text-label text-muted-foreground">{name}</dt>
                <dd className={cn('text-body whitespace-pre-line', name === '예약번호' && 'font-semibold tracking-wider')}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <aside className="self-start">
          <h2 className="text-title-md font-semibold">결제와 취소</h2>
          <PayRules studio={studio} className="mt-3.5" />
          <h2 className="mt-9 text-title-md font-semibold">이용 안내</h2>
          <dl className="mt-3.5 border-t border-foreground">
            {studio.guides.slice(0, 4).map(({ title, text }) => (
              <div key={title} className="border-b border-border py-3.5"><dt className="text-body font-medium">{title}</dt><dd className="mt-0.5 text-label text-pretty text-soft-foreground">{text}</dd></div>
            ))}
          </dl>
        </aside>
      </div>
    </div>
  )
}
