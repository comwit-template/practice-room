'use client'

import { clock, WEEKDAYS } from '@/lib/booking'
import { sampleSite } from '@/lib/site-mode'
import { won } from '@/lib/studio'
import { Button } from '@/lib/components/ui/button'
import type { Draft, Step } from './use-draft'

export type BarProps = { step: Step; busy: boolean; draft: Draft; onNext(): void }

const nextLabel = (step: Step, count: number) => ({ weeks: `${count}주 · 예약자 입력`, person: '신청 내용 확인', confirm: sampleSite ? `${count}주 신청 체험` : `${count}주 신청하기` })[step]

export function NextButton({ step, busy, draft, onNext }: BarProps) {
  const count = draft.picked.length
  return (
    <Button type="button" className="h-13 w-full text-body font-semibold" disabled={!count || busy} onClick={onNext}>
      {busy ? '처리 중…' : count ? nextLabel(step, count) : '일정 선택 필요'}
    </Button>
  )
}

/** 휴대폰에서 엄지가 닿는 아래에 총액과 다음 단추를 늘 둔다. */
export function NextBar(props: BarProps) {
  const { room, weekday, start, minutes, price, taken } = props.draft
  return (
    <div className="fixed inset-x-0 bottom-0 z-appbar flex items-center gap-4 border-t border-border bg-card px-5 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <p className="min-w-0 flex-1 leading-snug">
        <span className="block truncate text-title-sm font-semibold tabular-nums">{won(price.total)}</span>
        <span className="block truncate text-caption text-muted-foreground tabular-nums">{taken.length && props.step === 'weeks' ? `마감 ${taken.length}주 제외` : [room.name, start !== null && `${WEEKDAYS[weekday]} ${clock(start)}–${clock(start + minutes)}`].filter(Boolean).join(', ')}</span>
      </p>
      <div className="w-40 shrink-0"><NextButton {...props} /></div>
    </div>
  )
}
