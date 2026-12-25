import { won, type SeriesQuote } from '@/lib/studio'
import { cn } from '@/lib/utils'

/** 주마다의 값 아래에 놓는 할인과 총액. 요금 셈, 예약, 예약 확인이 함께 쓴다. */
export function SeriesTotal({ full, off, percent, total, weeks, className }: SeriesQuote & { className?: string }) {
  return (
    <dl className={cn('border-t border-foreground', className)}>
      <div className="flex justify-between gap-4 pt-3 text-body">
        <dt className="text-soft-foreground">{weeks.length}주</dt>
        <dd className="tabular-nums">{won(full)}</dd>
      </div>
      {off ? (
        <div className="flex justify-between gap-4 pt-1.5 text-body">
          <dt className="text-soft-foreground">이어서 쓰는 할인 {percent}%</dt>
          <dd className="tabular-nums">−{won(off)}</dd>
        </div>
      ) : null}
      <div className="flex items-baseline justify-between gap-4 pt-3">
        <dt className="text-body font-medium">총액</dt>
        <dd aria-live="polite" className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{won(total)}</dd>
      </div>
    </dl>
  )
}
