'use client'

import { sampleSite } from '@/lib/site-mode'
import { cn } from '@/lib/utils'
import { container, pageTitle } from '@/services/app/_components'
import { useBooking } from '@/services/app/state/booking'
import { useStudio } from '@/services/app/state/studio'
import { BookingCard } from './booking-card'
import { FindForm } from './find-form'
import { RecentList } from './recent-list'

export default function BookingPage() {
  const studio = useStudio((state) => ({ view: state.view.suspend() }))
  const booking = useBooking((state) => ({ shown: state.shown }))
  if (!studio.view.data) return null
  if (booking.shown.length) return <BookingCard weeks={booking.shown} studio={studio.view.data.studio} />
  return (
    <div className={cn(container, 'grid gap-12 pt-8 pb-20 sm:pt-14 sm:pb-28 lg:grid-cols-[26rem_1fr] lg:gap-20')}>
      <div>
        <h1 className={pageTitle}>예약 확인</h1>
        <p className="mt-2 text-body text-soft-foreground">{sampleSite ? '이 브라우저에서 체험할 때 사용한 예약번호와 전화번호를 입력해 주세요.' : '예약번호와 신청할 때 적은 전화번호를 입력해 주세요.'}</p>
        <FindForm />
      </div>
      <RecentList />
    </div>
  )
}
