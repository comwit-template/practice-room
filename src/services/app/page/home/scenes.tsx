'use client'

import type { Studio } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { container, Photo, sectionTitle } from '@/services/app/_components'

/** 연습하는 모습. 옆으로 이어지는 한 줄이고 화면 밖으로 넘어간다. */
export function Scenes({ scenes }: { scenes: Studio['scenes'] }) {
  if (!scenes.length) return null
  return (
    <section className="pt-24 md:pt-40">
      <h2 className={cn(container, sectionTitle)}>음악을 다시 처음으로</h2>
      <ul tabIndex={0} aria-label="연습하는 모습" className="no-scrollbar mt-7 flex snap-x gap-1 overflow-x-auto outline-none md:mt-12">
        {scenes.map(({ name, text, image }) => (
          <li key={name} className="w-[82vw] shrink-0 snap-start md:w-[46vw] xl:w-[38vw]">
            <Photo image={image} alt={text} sizes="(min-width: 1280px) 38vw, (min-width: 768px) 46vw, 82vw" className="aspect-[3/2] w-full" />
            <p className="px-5 pt-3 text-body md:pt-4"><span className="mr-2.5 font-semibold">{name}</span><span className="text-soft-foreground">{text}</span></p>
          </li>
        ))}
      </ul>
    </section>
  )
}
