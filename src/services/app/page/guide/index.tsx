'use client'

import { clockLabel } from '@/lib/booking'
import { cn } from '@/lib/utils'
import { container, pageTitle, sectionTitle } from '@/services/app/_components'
import { useStudio } from '@/services/app/state/studio'
import { Pieces } from '../home/pieces'

/** 들어오기 전에 볼 것. 신발과 소리 기준은 방마다 달라 표로 나란히 둔다. */
export default function Guide() {
  const studio = useStudio((state) => ({ view: state.view.suspend() }))
  if (!studio.view.data) return null
  const { studio: info, rooms } = studio.view.data
  return (
    <div className="pb-24 md:pb-36">
      <div className={cn(container, 'pt-8 md:pt-14')}>
        <h1 className={pageTitle}>이용 안내</h1>
        <dl className="mt-8 grid border-t border-foreground md:mt-14 md:grid-cols-2 md:gap-x-16">
          {info.guides.map(({ title, text }) => (
            <div key={title} className="border-b border-border py-5 md:py-7">
              <dt className="text-title-md font-semibold">{title}</dt>
              <dd className="mt-1.5 text-body text-pretty text-soft-foreground">{text}</dd>
            </div>
          ))}
        </dl>
        <section className="pt-20 md:pt-32">
          <h2 className={sectionTitle}>연습실별 이용 조건</h2>
          <ul className="mt-6 border-t border-foreground md:mt-10">
            {rooms.map((room) => (
              <li key={room.id} className="grid gap-x-8 gap-y-3 border-b border-border py-5 md:grid-cols-[1.2fr_0.6fr_1fr_1.6fr_1.2fr] md:items-baseline">
                <p className="wide text-[1.375rem] leading-none tracking-[-0.02em] text-primary">{room.name}</p>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 md:contents">
                  <Fact name="정원" value={`${room.maxPeople}명`} />
                  <Fact name="바닥" value={room.floor} />
                  <Fact name="신발" value={room.shoes} />
                  <Fact name="저음 제한 시작" value={room.quietFrom === null ? '제한 없음' : clockLabel(room.quietFrom)} />
                </dl>
              </li>
            ))}
          </ul>
          {info.roomNote ? <p className="mt-4 text-label text-muted-foreground">{info.roomNote}</p> : null}
        </section>
      </div>
      <Pieces pieces={info.pieces} className="pt-20 md:pt-32" />
    </div>
  )
}

const Fact = ({ name, value }: { name: string; value: string }) => (
  <div>
    <dt className="text-caption text-muted-foreground">{name}</dt>
    <dd className="mt-0.5 text-body text-pretty">{value}</dd>
  </div>
)
