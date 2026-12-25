'use client'

import { cn } from '@/lib/utils'
import { container, pageTitle } from '@/services/app/_components'
import { useStudio } from '@/services/app/state/studio'
import { RoomGrid } from '../home/room-rows'

export default function Rooms() {
  const studio = useStudio((state) => ({ view: state.view.suspend() }))
  if (!studio.view.data) return null
  const { studio: info, rooms } = studio.view.data
  return (
    <div className="pt-8 pb-24 md:pt-14 md:pb-36">
      <h1 className={cn(container, pageTitle)}>연습실</h1>
      <RoomGrid rooms={rooms} />
      {info.roomNote ? <p className={cn(container, 'mt-12 text-label text-muted-foreground')}>{info.roomNote}</p> : null}
    </div>
  )
}
