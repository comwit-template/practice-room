'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { StudioView } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { container, FloorMarks, planHref, spotMarks, usePlan, useRents, type PlanInput } from '@/services/app/_components'
import { Picker } from './picker'

/** 표시를 따라 움직인 잔상 둘과 세 번째 자리에서 멈춘 사람. 넓은 화면은 한 칸에 한 사람, 휴대폰은 두 줄 사이 가운데다. */
const DANCERS = [
  { image: '/marks/dancer-1.webp', at: 'left-[24%] md:left-[6.25%]', shade: 'opacity-25', order: 0 },
  { image: '/marks/dancer-2.webp', at: 'left-[37%] md:left-[18.75%]', shade: 'opacity-45', order: 1 },
  { image: '/marks/dancer-3.webp', at: 'left-[55%] md:left-[31.25%]', shade: '', order: 2 },
]

/**
 * 자두색 무용 바닥을 천장에서 내려다본다. 테이프로 붙인 자리 여덟 개가 이번 주부터 여덟 주이고,
 * 바로 아래에서 방, 요일, 시각을 바꾸면 이미 찬 주의 테이프가 떨어진다. 이름은 바닥 끝에 찍혀 있다.
 */
export function Hero({ studio, rooms }: Pick<StudioView, 'studio' | 'rooms'>) {
  const router = useRouter()
  const { calendar, failed } = useRents()
  const [input, setInput] = useState<PlanInput>({})
  const plan = usePlan({ studio, rooms }, calendar, input)
  const marks = plan.spots && plan.base ? spotMarks(plan.spots, plan.base) : null
  const { image, mobileImage } = studio.hero
  return (
    <>
      <section className="relative h-[max(27rem,125vw)] overflow-hidden bg-floor text-tape md:h-[max(calc(22rem+18vw),min(calc(100svh-10.5rem),60vw))] min-[88rem]:h-[max(calc(22rem+18vw),min(calc(100svh-7.25rem),60vw))]">
        <picture>
          <source media="(min-width: 768px)" srcSet={image.url} width={image.width} height={image.height} />
          <img src={mobileImage.url} width={mobileImage.width} height={mobileImage.height} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
        </picture>
        <p className={cn(container, 'absolute inset-x-0 top-[13%] text-title-lg font-medium tracking-[-0.02em] max-md:hidden lg:text-[1.625rem]')}>{studio.hero.title}</p>
        <div className={cn(container, 'absolute inset-x-0 top-15 bottom-[calc(14.5vw+0.75rem)] max-md:px-3 md:top-[36%] md:bottom-auto')}>
          <div className="relative h-full">
            <FloorMarks marks={marks} onPick={(index) => router.push(planHref(plan, plan.spots?.[index]?.day))} className="relative h-full content-between" labelClassName="md:mt-14" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              {DANCERS.map(({ image: src, at, shade, order }) => (
                <span key={src} style={{ '--i': order } as React.CSSProperties} className={cn('arrive absolute top-1/2 aspect-square w-[52%] -translate-x-1/2 -translate-y-1/2 md:top-12 md:w-[27%]', at)}>
                  <img src={src} alt="" width={900} height={900} className={cn('size-full', shade)} />
                </span>
              ))}
            </div>
          </div>
        </div>
        <h1 className="wide absolute inset-x-0 bottom-[1.6vw] print text-center text-[length:var(--name)] leading-[0.78] whitespace-nowrap max-md:bottom-3" style={{ '--name': `${NAME_WIDTH / studio.name.length}vw` } as React.CSSProperties}>
          {studio.name}<span className="sr-only"> {studio.koreanName}</span>
        </h1>
      </section>
      <Picker studio={studio} rooms={rooms} plan={plan} failed={failed} onChange={(change) => setInput((now) => ({ ...now, ...change }))} />
    </>
  )
}

/** 이름이 화면 폭을 꽉 채우는 글자 크기. 글자 수로 나눈다. */
const NAME_WIDTH = 94
