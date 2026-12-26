'use client'

import { useState } from 'react'
import Link from 'next/link'
import { lengthLabel } from '@/lib/booking'
import { openWeekdays, quoteSeries, rentLengths, WEEKS, won, type Room, type Studio } from '@/lib/studio'
import { Button } from '@/lib/components/ui/button'
import { SegmentedControl } from '@/lib/components/ui/segmented-control'
import { cn } from '@/lib/utils'
import { container, HoursTable, pageTitle, PayRules, RoomTabs, sectionTitle, SeriesTotal, Stepper } from '@/services/app/_components'
import { useStudio } from '@/services/app/state/studio'

export default function PricePage() {
  const studio = useStudio((state) => ({ view: state.view.suspend() }))
  if (!studio.view.data?.rooms.length) return null
  const { studio: info, rooms } = studio.view.data
  const discounts = [...info.series.discounts].sort((a, b) => a.weeks - b.weeks)
  return (
    <div className={cn(container, 'pt-8 pb-24 md:pt-14 md:pb-36')}>
      <h1 className={pageTitle}>연습실 대관료</h1>
      {info.priceNote ? <p className="mt-2 text-body text-pretty text-soft-foreground">{info.priceNote}</p> : null}
      <ul className="mt-8 border-t border-foreground md:mt-14">
        {rooms.map((room) => (
          <li key={room.id} className="grid gap-x-12 gap-y-4 border-b border-border py-6 md:grid-cols-[1fr_auto_auto] md:items-end md:py-9">
            <div>
              <h2 className="wide text-[1.75rem] leading-none tracking-[-0.03em] text-primary md:text-[3rem]">{room.name}</h2>
              <p className="mt-2.5 text-label text-soft-foreground md:text-body">{room.maxPeople}명까지, {lengthLabel(room.minMinutes)}부터</p>
            </div>
            <Hourly name="평일 시간당" amount={room.price} />
            <Hourly name="주말 시간당" amount={room.weekendPrice} />
          </li>
        ))}
      </ul>
      <Calculator studio={info} rooms={rooms} />
      <div className="grid gap-14 pt-20 md:grid-cols-2 md:gap-x-20 md:pt-36">
        <section>
          <h2 className={sectionTitle}>결제와 취소</h2>
          <PayRules studio={info} className="mt-5" />
        </section>
        <div className="space-y-14">
          {discounts.length ? (
            <section>
              <h2 className={sectionTitle}>정기 대관 할인</h2>
              <dl className="mt-5 border-t border-foreground text-body">
                {discounts.map(({ weeks, percent }) => <div key={weeks} className="flex justify-between gap-4 border-b border-border py-3.5"><dt className="text-soft-foreground">{weeks}주{weeks < WEEKS ? '부터' : ''}</dt><dd className="font-medium">모든 주 {percent}% 할인</dd></div>)}
              </dl>
            </section>
          ) : null}
          <section>
            <h2 className={sectionTitle}>운영 시간</h2>
            <HoursTable hours={info.hours} className="mt-5" />
          </section>
        </div>
      </div>
    </div>
  )
}

const Hourly = ({ name, amount }: { name: string; amount: number }) => (
  <p className="flex items-baseline justify-between gap-6 md:block md:text-right">
    <span className="text-label text-muted-foreground">{name}</span>
    <span className="block text-[1.5rem] leading-tight font-semibold tracking-[-0.03em] tabular-nums md:mt-1 md:text-[2.25rem]">{won(amount)}</span>
  </p>
)

/** 미리 셈해 보기. 예약과 서버가 쓰는 `quoteSeries` 를 그대로 쓴다. */
function Calculator({ studio, rooms }: { studio: Studio; rooms: Room[] }) {
  const [room, setRoom] = useState(rooms[0])
  const [weekend, setWeekend] = useState(false)
  const [length, setLength] = useState(120)
  const [weeks, setWeeks] = useState(WEEKS)
  const lengths = rentLengths(studio, room)
  const minutes = lengths.includes(length) ? length : room.minMinutes
  const at = lengths.indexOf(minutes)
  const day = openWeekdays(studio, room.week).find((d) => weekend === (d === 0 || d === 6))
  // 2023-01-02 는 월요일, 2023-01-07 은 토요일이다.
  const price = quoteSeries(Array.from({ length: weeks }, () => ({ room, day: weekend ? '2023-01-07' : '2023-01-02' })), minutes, studio.series.discounts)
  return (
    <section className="grid gap-9 pt-20 md:grid-cols-2 md:gap-20 md:pt-36">
      <div>
        <h2 className={sectionTitle}>주 수에 따른 대관료 계산</h2>
        <RoomTabs rooms={rooms} value={room.id} onChange={setRoom} className="mt-6 flex-wrap" />
        <div className="mt-6 flex flex-wrap gap-2">
          <SegmentedControl aria-label="요일" size="md" options={[{ value: 'week', label: '평일' }, { value: 'end', label: '주말' }]} value={weekend ? 'end' : 'week'} onValueChange={(value) => setWeekend(value === 'end')} className="h-12" />
          <Stepper label="이용 시간" value={minutes} text={lengthLabel(minutes)} canLess={at > 0} canMore={at < lengths.length - 1} onLess={() => setLength(lengths[at - 1])} onMore={() => setLength(lengths[at + 1])} />
          <Stepper label="주 수" value={weeks} text={`${weeks}주`} canLess={weeks > 1} canMore={weeks < WEEKS} onLess={() => setWeeks(weeks - 1)} onMore={() => setWeeks(weeks + 1)} />
        </div>
      </div>
      <div>
        <SeriesTotal {...price} />
        {day === undefined ? <p className="mt-6">이 연습실은 {weekend ? '주말' : '평일'}에 운영하지 않습니다.</p> : (
          <Button asChild className="mt-6 h-13 w-full text-body font-semibold"><Link href={`/reserve?room=${room.slug}&len=${minutes}&weeks=${weeks}&weekday=${day}`}>예약 가능 시간 보기</Link></Button>
        )}
      </div>
    </section>
  )
}
