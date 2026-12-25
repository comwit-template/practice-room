'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Studio } from '@/lib/studio'
import { focusRing } from '@/lib/interaction'
import { cn } from '@/lib/utils'
import { container } from '@/services/app/_components'
import { menu } from './menu'

const link = cn('flex min-h-11 items-center text-label font-medium underline-offset-8 hover:underline', focusRing)

/** 홈에서는 바닥 위에 메뉴만 얹는다. 이름은 바닥에 크게 찍혀 있다. 다른 화면에서는 왼쪽에 이름을 둔다. */
export function Header({ studio }: { studio: Studio }) {
  const pathname = usePathname()
  const home = pathname === '/'
  const here = (href: string) => pathname.startsWith(href)
  return (
    <header className={cn('z-sticky', home ? 'absolute inset-x-0 top-0 text-tape' : 'sticky top-0 border-b border-border bg-background')}>
      <div className={cn(container, 'flex h-14 items-center justify-between gap-6 md:h-18')}>
        <Link href="/" aria-label={`${studio.name} ${studio.koreanName} 첫 화면`} className={cn('flex min-h-11 items-center leading-none', home ? 'text-label font-semibold' : 'wide text-[1.0625rem] tracking-[-0.02em] text-primary md:text-[1.25rem]', focusRing)}>
          {home ? studio.koreanName : studio.name}
        </Link>
        <nav aria-label="주요 메뉴">
          <ul className="flex items-center gap-7 lg:gap-9">
            {menu.map(({ href, label }) => (
              <li key={href} className="max-md:hidden">
                <Link href={href} aria-current={here(href) ? 'page' : undefined} className={cn(link, here(href) && 'underline decoration-2')}>{label}</Link>
              </li>
            ))}
            <li className="md:hidden"><Link href="/guide" aria-current={here('/guide') ? 'page' : undefined} className={link}>이용 안내</Link></li>
            <li className="max-md:hidden"><Link href="/booking" aria-current={here('/booking') ? 'page' : undefined} className={cn(link, here('/booking') && 'underline decoration-2')}>예약 확인</Link></li>
            <li className="max-md:hidden">
              <Link href="/reserve" className={cn('flex h-11 items-center rounded-control px-6 text-label font-semibold transition-colors', home ? 'bg-tape text-primary hover:bg-white' : 'bg-primary text-primary-foreground hover:bg-primary-strong', focusRing)}>예약하기</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
