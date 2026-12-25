'use client'

import { useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, PlusIcon } from '@comwit/ui/icons'
import { Button } from '@/lib/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/lib/components/ui/sheet'
import { Skeleton } from '@/lib/components/ui/skeleton'
import { clockLabel, lengthLabel, WEEKDAYS } from '@/lib/booking'
import { won, type RoomInput } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { AdminPage, AdminPageHeader, adminCard, moved } from '@/services/admin/_components'
import { useAdminRoom } from '@/services/admin/state/room'
import { RoomForm } from './room-form'

const blank = (): RoomInput => ({
  name: '', line: '', text: '', price: 0, weekendPrice: 0, maxPeople: 10, minMinutes: 60, maxMinutes: 360,
  photos: [], floor: '', shoes: '', quietFrom: null, specs: [{ name: '크기', value: '' }, { name: '거울', value: '' }], included: [], active: true,
  week: Array.from({ length: 7 }, () => ({ open: true, opensAt: 600, closesAt: 1380 })),
})

export default function AdminRooms() {
  const room = useAdminRoom((state) => ({ rooms: state.rooms.load(), actions: state.actions }))
  const [editing, setEditing] = useState<{ id: string | null; room: RoomInput } | null>(null)
  const { data, isSuccess, isError, error } = room.rooms
  return (
    <AdminPage>
      <AdminPageHeader title="방과 요금" action={<Button type="button" className="h-11 px-5" onClick={() => setEditing({ id: null, room: blank() })}><PlusIcon /> 방 더하기</Button>} />
      {isError ? <p role="alert" className="text-body text-destructive">{error}</p> : null}
      <ul className="space-y-4">
        {!isSuccess && !isError ? [0, 1].map((index) => <li key={index}><Skeleton className="h-60 w-full rounded-card" /></li>) : null}
        {data.map(({ id, ...item }, index) => {
          const move = (to: number) => room.actions.reorder(moved(data, index, to).map((other) => other.id))
          return (
            <li key={id} className={cn(adminCard, 'p-4 sm:p-6', !item.active && 'bg-secondary')}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-title-lg font-normal">{item.name}{item.active ? null : <span className="ml-2 text-label text-muted-foreground">숨김</span>}</h2>
                  <p className="mt-0.5 text-body-sm text-soft-foreground">{item.line}</p>
                </div>
                <span className="flex shrink-0">
                  <Button type="button" variant="ghost" size="icon" disabled={index === 0} onClick={() => move(index - 1)} aria-label={`${item.name} 앞으로`}><ArrowUpIcon /></Button>
                  <Button type="button" variant="ghost" size="icon" disabled={index === data.length - 1} onClick={() => move(index + 1)} aria-label={`${item.name} 뒤로`}><ArrowDownIcon /></Button>
                </span>
              </div>
              <ul className="mt-4 grid grid-cols-3 gap-1" aria-label="사진">
                {item.photos.slice(0, 3).map((photo) => <li key={photo.url}><img src={photo.thumb ?? photo.url} width={photo.width} height={photo.height} alt="" className="aspect-[3/2] w-full object-cover" /></li>)}
              </ul>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border pt-4 text-label sm:grid-cols-4">
                {[
                  ['평일 한 시간', won(item.price)],
                  ['토·일 한 시간', won(item.weekendPrice)],
                  ['최소', lengthLabel(item.minMinutes)],
                  ['정원', `${item.maxPeople}명`],
                  ['바닥', item.floor],
                  ['소리', item.quietFrom === null ? '기준 없음' : `${clockLabel(item.quietFrom)}부터`],
                ].map(([name, value]) => <div key={name}><dt className="text-caption text-muted-foreground">{name}</dt><dd className="mt-0.5 font-medium tabular-nums">{value}</dd></div>)}
              </dl>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-label text-soft-foreground">{[1, 2, 3, 4, 5, 6, 0].filter((day) => item.week[day].open).map((day) => WEEKDAYS[day]).join(' · ')}</p>
                <Button type="button" variant="outline" className="h-11 bg-card px-5" onClick={() => setEditing({ id, room: item })} aria-label={`${item.name} 고치기`}>고치기</Button>
              </div>
            </li>
          )
        })}
      </ul>
      <Sheet open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <SheetContent side="right" glassVariant="frosted" className="flex w-full flex-col gap-0 bg-background p-0 sm:max-w-3xl">
          <SheetHeader className="border-b border-border px-6 py-5">
            <SheetTitle className="text-title-lg">{editing?.id ? `${editing.room.name} 고치기` : '방 더하기'}</SheetTitle>
            <SheetDescription className="sr-only">저장하면 사이트에 바로 보여요.</SheetDescription>
          </SheetHeader>
          {editing ? <RoomForm key={editing.id} id={editing.id} initial={editing.room} onClose={() => setEditing(null)} /> : null}
        </SheetContent>
      </Sheet>
    </AdminPage>
  )
}
