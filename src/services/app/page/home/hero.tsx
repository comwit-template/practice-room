'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { won, type StudioView } from '@/lib/studio'
import { focusRing } from '@/lib/interaction'
import { cn } from '@/lib/utils'
import { container, FloorMarks, planHref, spotMarks, usePlan, useRents, type PlanInput } from '@/services/app/_components'
import { Picker } from './picker'

const DANCERS = [
  { image: '/marks/dancer-1.webp', at: 'left-[10%]', shade: 'opacity-25', order: 0 },
  { image: '/marks/dancer-2.webp', at: 'left-[32%]', shade: 'opacity-45', order: 1 },
  { image: '/marks/dancer-3.webp', at: 'left-[62%]', shade: '', order: 2 },
]

export function Hero({ studio, rooms }: Pick<StudioView, 'studio' | 'rooms'>) {
  const router = useRouter()
  const { calendar, failed } = useRents()
  const [input, setInput] = useState<PlanInput>({})
  const plan = usePlan({ studio, rooms }, calendar, input)
  const marks = plan.spots && plan.base ? spotMarks(plan.spots, plan.base) : null
  const { image, mobileImage } = studio.hero
  return (
    <section className="relative overflow-hidden bg-floor text-tape">
      <picture>
        <source media="(min-width: 768px)" srcSet={image.url} width={image.width} height={image.height} />
        <img src={mobileImage.url} width={mobileImage.width} height={mobileImage.height} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
      </picture>
      <div className={cn(container, 'relative flex items-center pt-14 pb-4 md:pt-20 md:pb-7')}>
        <div className="w-[64%]">
          <h1 className="wide print whitespace-nowrap leading-none" style={{ fontSize: `min(${52 / studio.name.length}vw, ${790 / studio.name.length}px)` }}>
            {studio.name}<span className="sr-only"> {studio.koreanName}</span>
          </h1>
          <p className="mt-2 text-label font-medium md:mt-4 md:text-[1.5rem]">{studio.hero.title}</p>
        </div>
        <div aria-hidden="true" className="pointer-events-none relative w-[36%] h-[17vw] max-h-48">
          {DANCERS.map(({ image: src, at, shade, order }) => (
            <span key={src} style={{ '--i': order } as React.CSSProperties} className={cn('arrive absolute top-1/2 aspect-square w-[72%] md:w-[64%] -translate-x-1/2 -translate-y-1/2', at)}>
              <img src={src} alt="" width={900} height={900} className={cn('size-full', shade)} />
            </span>
          ))}
        </div>
      </div>
      <Picker rooms={rooms} plan={plan} failed={failed} onChange={(change) => setInput((now) => ({ ...now, ...change }))} />
      <div className={cn(container, 'relative py-3 md:py-9')}>
        <FloorMarks marks={marks} onPick={(index) => router.push(planHref(plan, plan.spots?.[index]?.day))} className="gap-y-1 md:gap-y-0" />
        <div className="mt-3 flex flex-col items-center gap-3 border-t border-tape/30 pt-3 md:mt-7 md:flex-row md:justify-between md:pt-6">
          {studio.hero.text ? <p className="text-center text-label text-balance md:text-left lg:text-[1.125rem]">{studio.hero.text}</p> : null}
          <div className="flex w-full shrink-0 items-center justify-between gap-3 md:w-auto md:gap-7">
            <div aria-live="polite">
              {marks ? <>
                <p className="text-caption md:text-label">{plan.picked.length}주 가능{plan.price.percent ? ` · ${plan.price.percent}% 할인` : ''}</p>
                <p className="text-title-sm font-semibold tabular-nums md:text-[1.375rem]">총 {won(plan.price.total)}</p>
              </> : null}
            </div>
            <Link href={planHref(plan)} className={cn('flex h-13 items-center rounded-control bg-tape px-4 text-label font-semibold text-primary transition-colors hover:bg-white md:h-15 md:px-8 md:text-body', focusRing)}>주별 일정 확인하기</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
