'use client'

import { useEffect, useState } from 'react'
import { shortDay } from '@/lib/booking'
import { WEEKS, type SpotState } from '@/lib/studio'
import { focusRing } from '@/lib/interaction'
import { cn } from '@/lib/utils'
import type { Mark } from './marks'

/** 손으로 붙인 것처럼 자리마다 조금씩 다르게 돌린다. 1부터 차례대로다. */
const TURNS = [-3, 2, 5, -4, 3, -2, 6, -5]
const TAPES: Partial<Record<SpotState, string>> = { open: '/marks/tape.webp', moved: '/marks/tape-blush.webp' }

/**
 * 바닥에 붙인 자리 표시 여덟 개. 한 자리가 한 주다. 첫 화면, 예약, 예약 확인이 함께 쓴다.
 * 비어 있는 주는 흰 테이프, 바꾼 주는 분홍 테이프, 찬 주와 뺀 주는 테이프를 떼어 낸 자국만 남는다.
 * 넓은 화면은 한 줄, 휴대폰은 두 줄 네 칸이다. marks 가 null 이면 숫자와 테이프만 먼저 놓는다.
 */
export function FloorMarks({ marks, selected, onPick, className, itemClassName, labelClassName }: { marks: Mark[] | null; selected?: string | null; onPick?(index: number): void; className?: string; itemClassName?: string; labelClassName?: string }) {
  const count = marks?.length ?? WEEKS
  // 처음에만 한 장씩 차례로 붙인다. 누른 다음에는 바로 바뀌어야 한다.
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 1200)
    return () => clearTimeout(timer)
  }, [])
  return (
    <ol className={cn('grid grid-cols-4 md:grid-cols-8', className)}>
      {Array.from({ length: count }, (_, index) => {
        const mark = marks?.[index]
        const state = mark?.state ?? 'open'
        const gone = !TAPES[state]
        const body = (
          <>
            <span aria-hidden="true" className="relative block aspect-square w-[58%] max-w-24">
              <img src="/marks/tape.webp" alt="" width={320} height={320} style={{ rotate: `${TURNS[index % 8]}deg` }} className={cn('absolute inset-0 size-full transition-opacity duration-slow', gone ? 'opacity-[0.13] blur-[1px]' : 'opacity-0')} />
              {gone ? null : <img key={state} src={TAPES[state]} alt="" width={320} height={320} style={{ rotate: `${TURNS[index % 8]}deg`, '--i': settled ? 0 : index } as React.CSSProperties} className="stick absolute inset-0 size-full drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]" />}
            </span>
            <span className={cn('mt-1.5 flex flex-col items-center transition-opacity md:mt-3', gone && 'opacity-60', labelClassName)}>
              <span className="wide text-[1.0625rem] leading-none md:text-[1.375rem]">{index + 1}</span>
              <span className={cn('mt-1 h-4 text-[0.8125rem] leading-4 tabular-nums md:text-label md:leading-4', gone && 'line-through decoration-1')}>{mark ? shortDay(mark.day) : ''}</span>
              <span className={cn('h-4 text-[0.6875rem] leading-4 whitespace-nowrap md:text-caption md:leading-4', state === 'moved' && 'font-semibold text-blush')}>{mark?.note}</span>
            </span>
          </>
        )
        const box = cn('flex w-full flex-col items-center rounded-control', itemClassName)
        return (
          <li key={index} className="min-w-0">
            {onPick && mark ? (
              <button
                type="button"
                data-week={mark.day}
                data-state={state}
                aria-label={mark.say}
                aria-pressed={selected === undefined ? undefined : selected === mark.day}
                onClick={() => onPick(index)}
                className={cn(box, 'cursor-pointer transition-colors duration-fast outline-none hover:bg-white/8', focusRing, selected === mark.day && 'bg-white/14 hover:bg-white/14')}
              >
                {body}
              </button>
            ) : (
              <span data-state={state} className={box}>{mark ? <span className="sr-only">{mark.say}</span> : null}{body}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** 천장에서 내려다본 바닥 위에 내용을 얹는다. 예약과 예약 확인이 쓴다. */
export function FloorBoard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('relative overflow-hidden bg-floor text-tape', className)}>
      <img src="/marks/floor-tile.webp" alt="" width={1600} height={700} className="absolute inset-0 size-full object-cover" />
      <div className="relative">{children}</div>
    </section>
  )
}
