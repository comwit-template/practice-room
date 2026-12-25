'use client'

import Link from 'next/link'
import type { Studio } from '@/lib/studio'
import { focusRing } from '@/lib/interaction'
import { cn } from '@/lib/utils'
import { container, FloorBoard } from '@/services/app/_components'

/** 다시 바닥으로 돌아와 끝난다. */
export function Closing({ studio }: { studio: Studio }) {
  return (
    <FloorBoard className="mt-24 md:mt-40">
      <div className={cn(container, 'flex flex-col items-start gap-8 py-16 md:flex-row md:items-end md:justify-between md:py-28')}>
        <p className="text-[1.75rem] leading-[1.3] font-semibold tracking-[-0.03em] text-balance md:text-[3rem]">{studio.hero.text}</p>
        <Link href="/reserve" className={cn('flex h-14 shrink-0 items-center rounded-control bg-tape px-8 text-body font-semibold text-primary transition-colors hover:bg-white', focusRing)}>매주 쓸 시간 고르기</Link>
      </div>
    </FloorBoard>
  )
}
