'use client'

import type { Studio } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { container, Photo, sectionTitle } from '@/services/app/_components'

/** 바닥, 바, 스피커처럼 방에 들어 있는 것. 홈과 이용 안내가 함께 쓴다. */
export function Pieces({ pieces, className }: { pieces: Studio['pieces']; className?: string }) {
  if (!pieces.length) return null
  return (
    <section className={cn(container, 'pt-24 md:pt-40', className)}>
      <h2 className={sectionTitle}>몸이 먼저 닿는 것들</h2>
      <ul className="mt-7 grid grid-cols-2 gap-x-2 gap-y-8 md:mt-12 md:grid-cols-3 md:gap-x-5 md:gap-y-12">
        {pieces.map(({ name, text, image }) => (
          <li key={name}>
            <Photo image={image} alt="" sizes="(min-width: 768px) 32vw, 48vw" className="aspect-square w-full" />
            <p className="mt-3 text-body font-semibold">{name}</p>
            <p className="mt-0.5 text-label text-pretty text-soft-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
