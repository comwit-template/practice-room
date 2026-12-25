'use client'

import { useStudio } from '@/services/app/state/studio'
import { Closing } from './closing'
import { Hero } from './hero'
import { Pieces } from './pieces'
import { RoomRows } from './room-rows'
import { Scenes } from './scenes'

/** 바닥에서 시작해 방, 사람, 물건을 지나 다시 바닥으로 끝난다. */
export default function Home() {
  const studio = useStudio((state) => ({ view: state.view.suspend() }))
  if (!studio.view.data) return null
  const { studio: info, rooms } = studio.view.data
  if (!rooms.length) return null
  return (
    <>
      <Hero studio={info} rooms={rooms} />
      <RoomRows rooms={rooms} />
      <Scenes scenes={info.scenes} />
      <Pieces pieces={info.pieces} />
      <Closing studio={info} />
    </>
  )
}
