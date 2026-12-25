import type { Studio } from '@/lib/studio'
import { cn } from '@/lib/utils'

/** 결제와 취소 기준. 고르는 화면, 확인 단계, 요금이 같은 글을 쓴다. */
export function PayRules({ studio, className }: { studio: Pick<Studio, 'series' | 'refunds'>; className?: string }) {
  return (
    <dl className={cn('border-t border-foreground text-body', className)}>
      <div className="border-b border-border py-3.5">
        <dt className="text-label text-muted-foreground">결제</dt>
        <dd className="mt-1 text-pretty">{studio.series.payment}</dd>
      </div>
      {studio.refunds.map(({ when, back }) => (
        <div key={when} className="flex justify-between gap-5 border-b border-border py-3.5">
          <dt className="text-soft-foreground">{when}</dt>
          <dd className="shrink-0 text-right">{back}</dd>
        </div>
      ))}
      <div className="py-3.5 text-label text-pretty text-muted-foreground">취소 기준은 한 주씩 따로 봐요. 한 주를 취소해도 남은 주의 요금은 그대로예요.</div>
    </dl>
  )
}
