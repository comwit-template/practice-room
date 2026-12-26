'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { clock, clockLabel, lengthLabel } from '@/lib/booking'
import { openRange, won, workDays } from '@/lib/studio'
import { Button } from '@/lib/components/ui/button'
import { cn } from '@/lib/utils'
import { bigButton, container, pageTitle, Photo, textLink } from '@/services/app/_components'
import { useStudio } from '@/services/app/state/studio'

/** 방 하나. 넓은 사진 한 장 위에 이름을 크게 얹고, 값과 기준을 표로 적는다. */
export default function RoomDetail() {
  const { slug } = useParams<{ slug: string }>()
  const studio = useStudio((state) => ({ view: state.view.suspend() }))
  if (!studio.view.data) return null
  const { studio: info, rooms } = studio.view.data
  const at = rooms.findIndex((one) => one.slug === decodeURIComponent(slug))
  const room = rooms[at]
  if (!room)
    return (
      <div className={cn(container, 'grid min-h-[60vh] place-content-center gap-5 text-center')}>
        <h1 className={pageTitle}>현재 대관할 수 없는 연습실입니다</h1>
        <p><Link href="/rooms" className={textLink}>다른 방 보기</Link></p>
      </div>
    )
  const range = openRange(info)
  const rows = [
    ['시간당 요금', `평일 ${won(room.price)}\n주말 ${won(room.weekendPrice)}`],
    ['이용 시간', `${lengthLabel(room.minMinutes)}부터 ${lengthLabel(room.maxMinutes)}까지`],
    ['정원', `${room.maxPeople}명`],
    ['바닥', room.floor],
    ['신발', room.shoes],
    ['소음 관리', room.quietFrom === null ? '별도 시간 제한 없음' : `${clockLabel(room.quietFrom)}부터 저음 줄이기`],
    ...room.specs.map(({ name, value }) => [name, value]),
    ['운영 시간', `${workDays(info, room.week)}\n${clock(range.from)} – ${clock(range.to)}`],
    ...(room.included.length ? [['기본 제공', room.included.join(', ')]] : []),
  ]
  const [cover, ...photos] = room.photos
  const next = rooms[(at + 1) % rooms.length]
  return (
    <div className="pb-24 md:pb-36">
      <div className="relative">
        <Photo image={cover} alt={`${room.name}. ${room.line}`} sizes="100vw" eager className="aspect-[3/2] w-full md:aspect-[21/10]" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#2b101d]/65 to-transparent" />
        <h1 className={cn(container, 'wide absolute inset-x-0 bottom-4 text-[clamp(3.25rem,13vw,13rem)] leading-[0.78] tracking-[-0.03em] text-tape md:bottom-8')}>{room.name}</h1>
      </div>
      <div className={cn(container, 'grid gap-10 pt-8 md:grid-cols-12 md:pt-14')}>
        <div className="md:col-span-5">
          <p className="text-[1.375rem] leading-snug font-semibold tracking-[-0.025em] text-balance md:text-[1.875rem]">{room.line}</p>
          <p className="mt-4 max-w-md text-body text-pretty text-soft-foreground">{room.text}</p>
          <Button asChild className={cn(bigButton, 'mt-7 max-sm:w-full')}><Link href={`/reserve?room=${room.slug}`}>{room.name} 예약 가능 시간 보기</Link></Button>
        </div>
        <dl className="border-t border-foreground md:col-span-6 md:col-start-7">
          {rows.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-6 border-b border-border py-3.5 text-body">
              <dt className="shrink-0 text-muted-foreground">{name}</dt>
              <dd className="text-right text-pretty whitespace-pre-line tabular-nums">{value}</dd>
            </div>
          ))}
          {info.roomNote ? <p className="pt-3.5 text-label text-muted-foreground">{info.roomNote}</p> : null}
        </dl>
      </div>
      {photos.length ? (
        <ul className="mt-14 grid gap-1 md:mt-24 md:grid-cols-2">
          {photos.map((image, index) => <li key={image.url} className={cn(photos.length % 2 === 1 && index === 0 && 'md:col-span-2')}><Photo image={image} alt={`${room.name} 안 모습 ${index + 2}`} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[3/2] w-full" /></li>)}
        </ul>
      ) : null}
      {next.id === room.id ? null : (
        <p className={cn(container, 'mt-10 flex items-baseline justify-between gap-6 md:mt-16')}>
          <span className="text-body text-muted-foreground">다음 방</span>
          <Link href={`/rooms/${next.slug}`} className="wide text-[2rem] leading-none tracking-[-0.03em] text-primary underline-offset-8 hover:underline md:text-[3.5rem]">{next.name}</Link>
        </p>
      )}
    </div>
  )
}
