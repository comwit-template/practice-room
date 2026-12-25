'use client'

import Link from 'next/link'
import { lengthLabel } from '@/lib/booking'
import { won, type Room } from '@/lib/studio'
import { focusRing } from '@/lib/interaction'
import { cn } from '@/lib/utils'
import { container, Photo, sectionTitle } from '@/services/app/_components'

/** 네 방을 화면 끝까지 채워 놓는다. 이름은 사진 위에 크게, 값과 정원은 아래에 작게 적는다. */
export function RoomRows({ rooms, className }: { rooms: Room[]; className?: string }) {
  return (
    <section className={cn('pt-20 md:pt-32', className)}>
      <h2 className={cn(container, sectionTitle)}>쓰임이 다른 방 {['', '하나', '둘', '셋', '넷', '다섯', '여섯'][rooms.length] ?? `${rooms.length}개`}</h2>
      <RoomGrid rooms={rooms} />
    </section>
  )
}

export function RoomGrid({ rooms }: { rooms: Room[] }) {
  return (
    <ul className="mt-7 grid gap-y-11 md:mt-12 md:grid-cols-2 md:gap-x-1 md:gap-y-16">
      {rooms.map((room) => (
        <li key={room.id}>
          <Link href={`/rooms/${room.slug}`} className={cn('group block', focusRing)}>
            <div className="relative overflow-hidden">
              <Photo image={room.photos[0]} alt={`${room.name}. ${room.line}`} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[3/2] w-full transition-transform duration-slower group-hover:scale-[1.015]" />
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#2b101d]/65 to-transparent" />
              <p className="wide absolute bottom-4 left-5 text-[clamp(2.5rem,6.2vw,6.5rem)] leading-[0.78] tracking-[-0.03em] text-tape sm:left-10 md:bottom-7">{room.name}</p>
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-0.5 px-5 pt-4 sm:px-10">
              <p className="text-title-sm font-medium text-pretty">{room.line}</p>
              <p className="text-right text-title-sm font-medium tabular-nums">{won(room.price)}</p>
              <p className="text-label text-muted-foreground">{room.floor} · {room.maxPeople}명까지</p>
              <p className="text-right text-label text-muted-foreground">한 시간, {lengthLabel(room.minMinutes)}부터</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
