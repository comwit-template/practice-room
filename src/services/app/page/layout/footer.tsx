'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Studio } from '@/lib/studio'
import { sampleSite } from '@/lib/site-mode'
import { cn } from '@/lib/utils'
import { container } from '@/services/app/_components'
import { menu } from './menu'

export function Footer({ studio }: { studio: Studio }) {
  const pathname = usePathname()
  if (pathname === '/reserve') return null
  const { contact, location } = studio
  const facts = [contact.owner && `대표 ${contact.owner}`, contact.businessNumber && `사업자등록번호 ${contact.businessNumber}`].filter(Boolean)
  return (
    <footer className="mt-auto border-t border-border">
      <div className={cn(container, 'grid gap-x-10 gap-y-7 py-10 md:grid-cols-[1fr_auto] md:py-14')}>
        <div>
          <p className="wide text-[1.375rem] leading-none tracking-[-0.02em] text-primary">{studio.name}</p>
          <address className="mt-5 space-y-1.5 text-label text-soft-foreground not-italic">
            <p>{studio.koreanName} · {location.address}</p>
            <p className="flex flex-wrap gap-x-4">
              <a href={`tel:${contact.phone}`} className="tabular-nums underline-offset-4 hover:underline">{contact.phone}</a>
              {contact.email ? <span>{contact.email}</span> : null}
            </p>
            {facts.length ? <p>{facts.join(' · ')}</p> : null}
          </address>
        </div>
        <nav aria-label="아래 메뉴">
          <ul className="grid grid-cols-3 gap-x-8 text-label sm:flex">
            {[...menu, { href: '/booking', label: '예약 확인' }].map(({ href, label }) => (
              <li key={href}><Link href={href} className="flex min-h-11 items-center underline-offset-4 hover:underline md:min-h-6">{label}</Link></li>
            ))}
          </ul>
        </nav>
        {sampleSite ? <p className="text-caption text-muted-foreground md:col-span-2">견본 사이트예요. 연습실과 예약 현황은 가상이고 사진은 AI로 만들었어요.</p> : null}
      </div>
    </footer>
  )
}
