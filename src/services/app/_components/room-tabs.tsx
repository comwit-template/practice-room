'use client'

import { Button } from '@/lib/components/ui/button'
import type { Room } from '@/lib/studio'
import { cn } from '@/lib/utils'

/** 방 고르기. 이름만 크게 두고 고른 방에만 테이프 한 줄을 긋는다. */
export function RoomTabs({ rooms, value, onChange, className }: { rooms: Room[]; value: string; onChange(room: Room): void; className?: string }) {
  if (rooms.length < 2) return null
  return (
    <div role="radiogroup" aria-label="방" className={cn('no-scrollbar flex gap-3.5 overflow-x-auto sm:gap-4.5', className)}>
      {rooms.map((room) => {
        const on = room.id === value
        return (
          <Button key={room.id} type="button" variant="plain" size="none" role="radio" aria-checked={on} onClick={() => onChange(room)} className={cn('wide h-11 shrink-0 border-b-3 text-[0.875rem] tracking-[-0.03em] sm:text-[0.9375rem]', on ? 'border-current' : 'border-transparent opacity-40 hover:opacity-100')}>
            {room.name}
          </Button>
        )
      })}
    </div>
  )
}
