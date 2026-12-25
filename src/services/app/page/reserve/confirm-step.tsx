'use client'

import { clock, dayLabel, lengthLabel, WEEKDAYS } from '@/lib/booking'
import type { Question, Studio } from '@/lib/studio'
import { sampleSite } from '@/lib/site-mode'
import { pageTitle, PayRules, SeriesTotal } from '@/services/app/_components'
import type { Person } from './person-step'
import { WeekRows } from './summary'
import type { Draft } from './use-draft'

export function ConfirmStep({ studio, draft, person, questions }: { studio: Studio; draft: Draft; person: Person; questions: Question[] }) {
  const { room, weekday, start, minutes, people, price, picked } = draft
  const rows = [
    ['방', room.name],
    ['시간', `매주 ${WEEKDAYS[weekday]}요일 ${clock(start!)} – ${clock(start! + minutes)}, ${lengthLabel(minutes)}`],
    ['기간', `${dayLabel(picked[0].day)}부터 ${dayLabel(picked.at(-1)!.day)}까지 ${picked.length}주`],
    ['인원', `${people}명`],
    ['예약자', [person.name, person.phone].filter(Boolean).join(' · ')],
    ...questions.flatMap(({ id, label }) => (person.answers[id] ? [[label, person.answers[id]]] : [])),
    ...(person.memo.trim() ? [['미리 하고 싶은 말', person.memo]] : []),
  ]
  return (
    <>
      <h1 className={pageTitle}>{picked.length}주를 이대로 신청할까요?</h1>
      <dl className="mt-7 border-t border-foreground">
        {rows.map(([name, value]) => (
          <div key={name} className="grid gap-0.5 border-b border-border py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-6">
            <dt className="text-label text-muted-foreground">{name}</dt>
            <dd className="text-body whitespace-pre-line tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="lg:hidden">
        <WeekRows draft={draft} className="mt-9" />
        <SeriesTotal {...price} />
      </div>
      <h2 className="mt-10 text-title-md font-semibold">결제와 취소</h2>
      <PayRules studio={studio} className="mt-3.5" />
      <p className="mt-2 text-body text-pretty text-soft-foreground">신청하면 연습실에서 확인하고 전화나 문자로 확정해 드려요. 지금은 돈을 내지 않아요.</p>
      {sampleSite ? <p className="mt-7 rounded-control bg-primary-surface px-4 py-3 text-label text-primary-surface-foreground">지금은 견본이라 신청해도 연습실에 접수되지 않고 이 브라우저에만 남아요.</p> : null}
    </>
  )
}
